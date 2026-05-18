/**
 * searchIntent.service.js — Search Intent Enrichment Service
 *
 * Handles:
 * 1. Storing search context alongside leads
 * 2. Inferring Google queries from GSC aggregated data
 * 3. Calculating intent score boosts from high-value keywords
 * 4. Providing search analytics aggregations
 */

const { PrismaClient } = require('@prisma/client');
const logger = require('../utils/logger');

const prisma = new PrismaClient();

// ── High-intent keyword categories ─────────────────────────────────
const HIGH_INTENT_PATTERNS = [
  { pattern: /\b(pricing|price|cost|plans?|subscription)\b/i, category: 'pricing',    boost: 35 },
  { pattern: /\b(demo|trial|free\s*trial|book|schedule)\b/i,  category: 'demo',       boost: 40 },
  { pattern: /\b(enterprise|business|corporate)\b/i,          category: 'enterprise', boost: 30 },
  { pattern: /\b(buy|purchase|order|checkout)\b/i,             category: 'purchase',   boost: 45 },
  { pattern: /\b(alternative|vs|versus|compare|competitor)\b/i, category: 'comparison', boost: 25 },
  { pattern: /\b(integrat|api|sdk|webhook|connect)\b/i,       category: 'technical',  boost: 20 },
  { pattern: /\b(review|testimonial|case\s*study)\b/i,        category: 'validation', boost: 15 },
];

/**
 * Classify a query into intent categories and compute a score boost
 * @param {string} query
 * @returns {{ categories: string[], boost: number, isHighIntent: boolean }}
 */
function classifyQueryIntent(query) {
  if (!query) return { categories: [], boost: 0, isHighIntent: false };

  const categories = [];
  let boost = 0;

  for (const { pattern, category, boost: b } of HIGH_INTENT_PATTERNS) {
    if (pattern.test(query)) {
      categories.push(category);
      boost = Math.max(boost, b); // Take the highest boost, don't stack
    }
  }

  return {
    categories,
    boost: Math.min(boost, 50), // Cap at 50 bonus points
    isHighIntent: boost >= 25,
  };
}

/**
 * Store a search context record linked to a lead visit
 * @param {object} params
 * @param {string} params.leadId
 * @param {string} params.organizationId
 * @param {object} params.searchContext - Parsed search referrer data
 * @param {string} params.landingPath
 */
async function storeSearchContext({ leadId, organizationId, searchContext, landingPath }) {
  if (!searchContext) return null;

  try {
    const intentClassification = classifyQueryIntent(searchContext.query);

    const record = await prisma.searchContext.create({
      data: {
        leadId,
        organizationId: organizationId || null,
        engine:         searchContext.engine,
        query:          searchContext.query,
        querySource:    searchContext.query ? 'referrer' : 'pending_gsc',
        searchType:     searchContext.searchType || 'web',
        serpPage:        searchContext.page || 1,
        landingPath:    landingPath || null,
        rawReferrer:    searchContext.rawUrl || null,
        intentCategories: intentClassification.categories,
        intentBoost:    intentClassification.boost,
        isHighIntent:   intentClassification.isHighIntent,
        confidence:     searchContext.query ? 1.0 : 0.0, // 100% for direct referrer, 0% until GSC enriched
      },
    });

    return record;
  } catch (err) {
    logger.error('Failed to store search context (non-fatal)', { error: err.message, leadId });
    return null;
  }
}

/**
 * Infer the most likely Google query for a given landing page using GSC data.
 * Returns the top query if its click share exceeds the confidence threshold.
 *
 * @param {string} organizationId
 * @param {string} landingPagePath - e.g. '/products/enterprise-pricing'
 * @param {string} searchType - 'web' | 'image' | etc.
 * @param {number} [confidenceThreshold=0.5] - Minimum click share to accept
 * @returns {object|null}
 */
async function inferGoogleQuery(organizationId, landingPagePath, searchType = 'web', confidenceThreshold = 0.5) {
  try {
    // Find GSC rows matching this landing page, ordered by clicks descending
    const gscRows = await prisma.gscQueryData.findMany({
      where: {
        organizationId,
        page: { contains: landingPagePath },
        clicks: { gt: 0 },
      },
      orderBy: { clicks: 'desc' },
      take: 10,
    });

    if (gscRows.length === 0) return null;

    // Calculate click share
    const totalClicks = gscRows.reduce((sum, r) => sum + r.clicks, 0);
    const topRow = gscRows[0];
    const topShare = topRow.clicks / totalClicks;

    // Build alternatives list
    const alternatives = gscRows.slice(1, 5).map(row => ({
      query:    row.query,
      share:    +(row.clicks / totalClicks).toFixed(3),
      clicks:   row.clicks,
      position: row.position,
    }));

    if (topShare < confidenceThreshold) {
      return {
        inferred_query:   topRow.query,
        confidence:       +topShare.toFixed(3),
        below_threshold:  true,
        alternatives,
        average_position: topRow.position,
        total_clicks:     totalClicks,
      };
    }

    return {
      inferred_query:   topRow.query,
      confidence:       +topShare.toFixed(3),
      below_threshold:  false,
      alternatives,
      average_position: topRow.position,
      total_clicks:     totalClicks,
    };
  } catch (err) {
    logger.error('GSC query inference failed', { error: err.message, landingPagePath });
    return null;
  }
}

/**
 * Enrich all pending (query=null) Google search contexts for an org
 * Called after GSC data is refreshed.
 *
 * @param {string} organizationId
 * @returns {number} Number of contexts enriched
 */
async function enrichPendingGoogleContexts(organizationId) {
  let enrichedCount = 0;

  try {
    const pendingContexts = await prisma.searchContext.findMany({
      where: {
        organizationId,
        engine: 'Google',
        query: null,
        querySource: 'pending_gsc',
      },
      take: 500,
    });

    for (const ctx of pendingContexts) {
      const inference = await inferGoogleQuery(organizationId, ctx.landingPath);

      if (inference && !inference.below_threshold) {
        const intentClassification = classifyQueryIntent(inference.inferred_query);

        await prisma.searchContext.update({
          where: { id: ctx.id },
          data: {
            query:            inference.inferred_query,
            querySource:      'gsc_inferred',
            confidence:       inference.confidence,
            intentCategories: intentClassification.categories,
            intentBoost:      intentClassification.boost,
            isHighIntent:     intentClassification.isHighIntent,
          },
        });

        enrichedCount++;

        logger.debug(`📊 GSC enriched: "${inference.inferred_query}" → ${ctx.landingPath} (${(inference.confidence * 100).toFixed(0)}%)`, {
          leadId: ctx.leadId,
          query: inference.inferred_query,
          confidence: inference.confidence,
        });
      }
    }

    logger.info(`GSC enrichment complete: ${enrichedCount}/${pendingContexts.length} contexts enriched`, {
      organizationId,
      enriched: enrichedCount,
      total: pendingContexts.length,
    });
  } catch (err) {
    logger.error('Batch GSC enrichment failed', { error: err.message, organizationId });
  }

  return enrichedCount;
}

/**
 * Get search intent analytics for an organization
 * @param {string} organizationId
 * @param {number} days - Lookback period
 */
async function getSearchIntentAnalytics(organizationId, days = 30) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  try {
    const [
      engineBreakdown,
      topQueries,
      highIntentCount,
      totalSearchVisits,
      googleWithQuery,
      googleWithoutQuery,
    ] = await Promise.all([
      // Engine distribution
      prisma.searchContext.groupBy({
        by: ['engine'],
        where: { organizationId, createdAt: { gte: since } },
        _count: { engine: true },
        orderBy: { _count: { engine: 'desc' } },
      }),

      // Top queries (non-null)
      prisma.searchContext.groupBy({
        by: ['query'],
        where: {
          organizationId,
          createdAt: { gte: since },
          query: { not: null },
        },
        _count: { query: true },
        orderBy: { _count: { query: 'desc' } },
        take: 20,
      }),

      // High-intent visits
      prisma.searchContext.count({
        where: { organizationId, createdAt: { gte: since }, isHighIntent: true },
      }),

      // Total search visits
      prisma.searchContext.count({
        where: { organizationId, createdAt: { gte: since } },
      }),

      // Google visits WITH inferred query
      prisma.searchContext.count({
        where: {
          organizationId,
          createdAt: { gte: since },
          engine: 'Google',
          query: { not: null },
        },
      }),

      // Google visits WITHOUT query
      prisma.searchContext.count({
        where: {
          organizationId,
          createdAt: { gte: since },
          engine: 'Google',
          query: null,
        },
      }),
    ]);

    return {
      period: { days, since: since.toISOString() },
      totalSearchVisits,
      highIntentVisits: highIntentCount,
      googleEnrichmentRate: googleWithQuery + googleWithoutQuery > 0
        ? +(googleWithQuery / (googleWithQuery + googleWithoutQuery)).toFixed(3)
        : null,
      engineBreakdown: engineBreakdown.map(e => ({
        engine: e.engine,
        visits: e._count.engine,
      })),
      topQueries: topQueries.map(q => ({
        query: q.query,
        count: q._count.query,
      })),
    };
  } catch (err) {
    logger.error('Search intent analytics failed', { error: err.message });
    return null;
  }
}

module.exports = {
  classifyQueryIntent,
  storeSearchContext,
  inferGoogleQuery,
  enrichPendingGoogleContexts,
  getSearchIntentAnalytics,
  HIGH_INTENT_PATTERNS,
};
