/**
 * gscFetch.job.js — Google Search Console Daily Data Pipeline
 *
 * Runs as a cron job (daily) to pull query × page performance data
 * from the Google Search Console API and store it for query inference.
 *
 * Prerequisites:
 *   - Service account JSON key at path specified by GSC_KEY_FILE env var
 *   - GSC_SITE_URL env var (e.g. 'https://yoursite.com')
 *   - googleapis npm package installed
 *
 * In development/demo mode (no GSC credentials), generates mock data.
 */

const { PrismaClient } = require('@prisma/client');
const logger = require('../utils/logger');
const { enrichPendingGoogleContexts } = require('../services/searchIntent.service');

const prisma = new PrismaClient();

// ── Mock GSC Data (for dev/demo without real Google API creds) ────
const MOCK_GSC_DATA = [
  { query: 'enterprise pricing api',         page: '/products/enterprise-pricing',   clicks: 340, impressions: 4200, ctr: 0.081, position: 2.1 },
  { query: 'enterprise saas pricing',        page: '/products/enterprise-pricing',   clicks: 28,  impressions: 850,  ctr: 0.033, position: 5.4 },
  { query: 'lead scoring software',          page: '/features/lead-scoring',         clicks: 215, impressions: 3100, ctr: 0.069, position: 3.2 },
  { query: 'intent data platform',           page: '/',                              clicks: 180, impressions: 2800, ctr: 0.064, position: 4.1 },
  { query: 'visitor tracking saas',          page: '/features',                      clicks: 145, impressions: 2200, ctr: 0.066, position: 3.8 },
  { query: 'website visitor identification', page: '/features/visitor-id',           clicks: 120, impressions: 1900, ctr: 0.063, position: 4.5 },
  { query: 'b2b intent signals',            page: '/blog/intent-signals',           clicks: 95,  impressions: 1500, ctr: 0.063, position: 5.1 },
  { query: 'signalsnap demo',               page: '/demo',                          clicks: 78,  impressions: 450,  ctr: 0.173, position: 1.3 },
  { query: 'signalsnap pricing',            page: '/pricing',                       clicks: 65,  impressions: 380,  ctr: 0.171, position: 1.5 },
  { query: 'best lead intelligence tools',  page: '/blog/best-tools',               clicks: 55,  impressions: 1200, ctr: 0.046, position: 6.2 },
  { query: 'real time lead scoring',        page: '/features/lead-scoring',         clicks: 42,  impressions: 900,  ctr: 0.047, position: 5.9 },
  { query: 'ip to company lookup',          page: '/features/visitor-id',           clicks: 38,  impressions: 750,  ctr: 0.051, position: 6.7 },
  { query: 'buy intent data',               page: '/products/enterprise-pricing',   clicks: 22,  impressions: 500,  ctr: 0.044, position: 7.2 },
  { query: 'lead scoring free trial',       page: '/pricing',                       clicks: 18,  impressions: 320,  ctr: 0.056, position: 4.8 },
  { query: 'compare lead scoring tools',    page: '/blog/best-tools',               clicks: 15,  impressions: 280,  ctr: 0.054, position: 7.5 },
];

/**
 * Pull data from Google Search Console API (production)
 * @param {string} siteUrl - e.g. 'https://yoursite.com'
 * @param {string} startDate - YYYY-MM-DD
 * @param {string} endDate - YYYY-MM-DD
 * @returns {Array}
 */
async function pullGSCData(siteUrl, startDate, endDate) {
  try {
    // Dynamic import — googleapis is optional (only needed for production GSC)
    const { google } = require('googleapis');

    const keyFile = process.env.GSC_KEY_FILE;
    if (!keyFile) {
      logger.warn('GSC_KEY_FILE not set — skipping real GSC fetch');
      return null;
    }

    const auth = new google.auth.GoogleAuth({
      keyFile,
      scopes: ['https://www.googleapis.com/auth/webmasters.readonly'],
    });

    const client = await auth.getClient();
    const searchconsole = google.searchconsole({ version: 'v1', auth: client });

    const res = await searchconsole.searchanalytics.query({
      siteUrl,
      requestBody: {
        startDate,
        endDate,
        dimensions: ['query', 'page'],
        rowLimit: 10000,
        aggregationType: 'auto',
      },
    });

    return (res.data.rows || []).map(row => ({
      query:       row.keys[0],
      page:        row.keys[1],
      clicks:      row.clicks,
      impressions: row.impressions,
      ctr:         row.ctr,
      position:    row.position,
    }));
  } catch (err) {
    logger.error('GSC API fetch failed', { error: err.message });
    return null;
  }
}

/**
 * Store GSC rows into the database
 * @param {string} organizationId
 * @param {string} date - YYYY-MM-DD
 * @param {Array} rows
 */
async function storeGSCData(organizationId, date, rows) {
  let stored = 0;

  for (const row of rows) {
    try {
      await prisma.gscQueryData.upsert({
        where: {
          organizationId_date_query_page: {
            organizationId,
            date: new Date(date),
            query: row.query,
            page: row.page,
          },
        },
        create: {
          organizationId,
          date: new Date(date),
          query:       row.query,
          page:        row.page,
          clicks:      row.clicks,
          impressions: row.impressions,
          ctr:         row.ctr,
          position:    row.position,
        },
        update: {
          clicks:      row.clicks,
          impressions: row.impressions,
          ctr:         row.ctr,
          position:    row.position,
        },
      });
      stored++;
    } catch (err) {
      logger.error('GSC row upsert failed (non-fatal)', { error: err.message, query: row.query });
    }
  }

  return stored;
}

/**
 * Run the full GSC fetch + enrich pipeline
 * Called by cron scheduler or manually via API
 */
async function runGSCPipeline(organizationId) {
  const startTime = Date.now();

  // Calculate date range (yesterday — GSC data has ~2 day lag)
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const twoDaysAgo = new Date();
  twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);

  const startDate = twoDaysAgo.toISOString().split('T')[0];
  const endDate = yesterday.toISOString().split('T')[0];

  logger.info(`🔄 GSC pipeline starting`, { organizationId, startDate, endDate });

  // Step 1: Fetch GSC data (or use mock)
  const siteUrl = process.env.GSC_SITE_URL;
  let rows = null;

  if (siteUrl && process.env.GSC_KEY_FILE) {
    rows = await pullGSCData(siteUrl, startDate, endDate);
  }

  if (!rows) {
    // Use mock data for development / demo
    logger.info('Using mock GSC data (no credentials configured)');
    rows = MOCK_GSC_DATA;
  }

  // Step 2: Store in database
  const stored = await storeGSCData(organizationId, endDate, rows);

  // Step 3: Enrich pending Google search contexts
  const enriched = await enrichPendingGoogleContexts(organizationId);

  const elapsed = Date.now() - startTime;
  logger.info(`✅ GSC pipeline complete`, {
    organizationId,
    rowsFetched: rows.length,
    rowsStored: stored,
    contextsEnriched: enriched,
    durationMs: elapsed,
  });

  return {
    rowsFetched: rows.length,
    rowsStored: stored,
    contextsEnriched: enriched,
    durationMs: elapsed,
    dateRange: { startDate, endDate },
  };
}

/**
 * Start the daily GSC cron job
 * Runs at 06:00 UTC every day
 */
function startGSCFetchJob() {
  const INTERVAL_MS = 24 * 60 * 60 * 1000; // 24 hours

  // Calculate delay to next 06:00 UTC
  const now = new Date();
  const next6am = new Date(now);
  next6am.setUTCHours(6, 0, 0, 0);
  if (now >= next6am) next6am.setDate(next6am.getDate() + 1);

  const delay = next6am.getTime() - now.getTime();

  logger.info(`📅 GSC fetch job scheduled`, {
    nextRun: next6am.toISOString(),
    delayMs: delay,
  });

  // First run at next 06:00 UTC, then every 24h
  setTimeout(async () => {
    await runForAllOrgs();
    setInterval(runForAllOrgs, INTERVAL_MS);
  }, delay);

  // Also run once at startup after 30s (for dev convenience)
  if (process.env.NODE_ENV !== 'production') {
    setTimeout(async () => {
      logger.info('🔄 Running initial GSC fetch (dev mode)...');
      await runForAllOrgs();
    }, 30000);
  }
}

/**
 * Run GSC pipeline for all organizations
 */
async function runForAllOrgs() {
  try {
    const orgs = await prisma.organization.findMany({
      select: { id: true, name: true },
    });

    for (const org of orgs) {
      try {
        await runGSCPipeline(org.id);
      } catch (err) {
        logger.error(`GSC pipeline failed for org ${org.name}`, { error: err.message });
      }
    }
  } catch (err) {
    logger.error('GSC batch run failed', { error: err.message });
  }
}

module.exports = { runGSCPipeline, startGSCFetchJob, pullGSCData, storeGSCData };
