/**
 * searchIntent.routes.js — Search Intent API Routes
 *
 * Endpoints:
 *   POST /api/search-intent/enrich/google-query — Infer Google query for a landing page
 *   GET  /api/search-intent/analytics            — Search intent analytics
 *   POST /api/search-intent/gsc/refresh          — Trigger manual GSC data refresh
 *   GET  /api/search-intent/beacon               — 1×1 image beacon (no-JS capture)
 *   GET  /api/search-intent/lead/:leadId         — Get search context for a lead
 */

const express = require('express');
const cors = require('cors');
const { authenticate } = require('../middleware/auth.middleware');
const { inferGoogleQuery, getSearchIntentAnalytics } = require('../services/searchIntent.service');
const { runGSCPipeline } = require('../jobs/gscFetch.job');
const { parseSearchReferrer } = require('../utils/searchReferrer');
const { PrismaClient } = require('@prisma/client');
const logger = require('../utils/logger');

const router = express.Router();
const prisma = new PrismaClient();

// ── 1×1 Transparent GIF (47 bytes) ──────────────────────────────
const TRANSPARENT_GIF = Buffer.from(
  'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
  'base64'
);

/**
 * GET /api/search-intent/beacon
 * No-JS image beacon for capturing referrer from static sites.
 * Usage: <img src="https://api.yoursite.com/api/search-intent/beacon?sid=SESSION_ID" width="1" height="1" style="display:none" />
 *
 * The browser sends the Referer header automatically with the image request.
 * Ad-blockers rarely block custom-domain pixel images.
 */
router.get('/beacon', cors({ origin: '*' }), async (req, res) => {
  // Always respond with the GIF immediately
  res.set({
    'Content-Type': 'image/gif',
    'Content-Length': TRANSPARENT_GIF.length,
    'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
    'Pragma': 'no-cache',
    'Expires': '0',
    'Access-Control-Allow-Origin': '*',
  });
  res.end(TRANSPARENT_GIF);

  // Fire-and-forget: parse referrer and log
  (async () => {
    try {
      const referrer = req.headers.referer || req.headers.referrer || req.query.ref || '';
      const parsed = parseSearchReferrer(referrer);

      if (parsed) {
        logger.info('🖼️  Beacon captured search intent', {
          engine: parsed.engine,
          query: parsed.query,
          landing: req.query.lurl || referrer,
          sid: req.query.sid,
        });

        // If we have a session ID, try to find the lead and store context
        if (req.query.sid) {
          const lead = await prisma.lead.findFirst({
            where: { sessionId: req.query.sid },
            orderBy: { createdAt: 'desc' },
          });

          if (lead) {
            const { storeSearchContext } = require('../services/searchIntent.service');
            await storeSearchContext({
              leadId: lead.id,
              organizationId: lead.organizationId,
              searchContext: parsed,
              landingPath: req.query.lurl || null,
            });
          }
        }
      }
    } catch (err) {
      logger.error('Beacon processing error (non-fatal)', { error: err.message });
    }
  })();
});

// ── Authenticated Routes ────────────────────────────────────────
router.use(authenticate);

/**
 * POST /api/search-intent/enrich/google-query
 * Infer the most likely Google query for a landing page.
 *
 * Body: { landing_page_path: string, search_type?: string }
 */
router.post('/enrich/google-query', async (req, res) => {
  try {
    const { landing_page_path, search_type = 'web' } = req.body;

    if (!landing_page_path) {
      return res.status(400).json({ error: 'landing_page_path is required' });
    }

    const orgId = req.user?.organizationId;
    const result = await inferGoogleQuery(orgId, landing_page_path, search_type);

    if (!result) {
      return res.status(404).json({
        error: 'No GSC data available for this page',
        hint: 'Ensure GSC data has been fetched. Run POST /api/search-intent/gsc/refresh',
      });
    }

    res.json(result);
  } catch (err) {
    logger.error('Google query enrichment error', { error: err.message });
    res.status(500).json({ error: 'Enrichment failed' });
  }
});

/**
 * GET /api/search-intent/analytics
 * Returns search intent analytics for the authenticated user's org.
 * Query: ?days=30
 */
router.get('/analytics', async (req, res) => {
  try {
    const days = Math.min(parseInt(req.query.days || '30', 10), 90);
    const orgId = req.user?.organizationId;

    const analytics = await getSearchIntentAnalytics(orgId, days);

    if (!analytics) {
      return res.status(500).json({ error: 'Failed to compute analytics' });
    }

    res.json(analytics);
  } catch (err) {
    logger.error('Search intent analytics error', { error: err.message });
    res.status(500).json({ error: 'Analytics failed' });
  }
});

/**
 * POST /api/search-intent/gsc/refresh
 * Manually trigger a GSC data fetch + enrichment pipeline.
 * Admin only.
 */
router.post('/gsc/refresh', async (req, res) => {
  try {
    if (req.user?.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const orgId = req.user?.organizationId;
    if (!orgId) {
      return res.status(400).json({ error: 'Organization context required' });
    }

    // Run pipeline async, respond immediately
    res.json({ status: 'started', message: 'GSC refresh pipeline started' });

    runGSCPipeline(orgId).catch(err => {
      logger.error('Manual GSC refresh failed', { error: err.message });
    });
  } catch (err) {
    logger.error('GSC refresh trigger error', { error: err.message });
    res.status(500).json({ error: 'Failed to start GSC refresh' });
  }
});

/**
 * GET /api/search-intent/lead/:leadId
 * Get all search contexts for a specific lead.
 */
router.get('/lead/:leadId', async (req, res) => {
  try {
    const { leadId } = req.params;

    const contexts = await prisma.searchContext.findMany({
      where: { leadId },
      orderBy: { createdAt: 'desc' },
    });

    if (contexts.length === 0) {
      return res.json({
        leadId,
        searchContexts: [],
        summary: null,
      });
    }

    // Build summary
    const latestWithQuery = contexts.find(c => c.query);
    const engines = [...new Set(contexts.map(c => c.engine))];
    const highIntentVisits = contexts.filter(c => c.isHighIntent).length;

    res.json({
      leadId,
      searchContexts: contexts,
      summary: {
        totalSearchVisits: contexts.length,
        highIntentVisits,
        engines,
        latestQuery: latestWithQuery?.query || null,
        latestQueryConfidence: latestWithQuery?.confidence || null,
        latestQuerySource: latestWithQuery?.querySource || null,
      },
    });
  } catch (err) {
    logger.error('Lead search context fetch error', { error: err.message });
    res.status(500).json({ error: 'Failed to fetch search context' });
  }
});

module.exports = router;
