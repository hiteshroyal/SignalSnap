/**
 * searchIntent.middleware.js — Server-Side Search Intent Capture
 *
 * Runs before any route handler. Extracts search engine context from the
 * HTTP Referer header and attaches it to req.searchContext. This is immune
 * to ad-blockers and client-side script failures.
 *
 * For non-search referrers, req.searchContext will be null.
 * For Google referrers, req.searchContext.query will be null (enriched later via GSC).
 */

const { parseSearchReferrer } = require('../utils/searchReferrer');
const logger = require('../utils/logger');

/**
 * Middleware: attach search context to every request
 */
function captureSearchIntent(req, res, next) {
  try {
    const referrer = req.headers.referer || req.headers.referrer || '';
    const parsed = parseSearchReferrer(referrer);

    // Always attach (null if not from search)
    req.searchContext = parsed;

    // Build enriched intent payload for downstream consumers
    if (parsed) {
      req.searchIntentPayload = {
        engine:       parsed.engine,
        query:        parsed.query,
        searchType:   parsed.searchType,
        serpPage:      parsed.page,
        landingUrl:   `${req.protocol}://${req.hostname}${req.originalUrl}`,
        landingPath:  req.originalUrl.split('?')[0],
        referrer:     referrer,
        ip:           req.ip || req.headers['x-forwarded-for']?.split?.(',')?.[0]?.trim?.(),
        userAgent:    req.headers['user-agent'],
        acceptLang:   req.headers['accept-language'],
        timestamp:    new Date().toISOString(),
        extras:       parsed.extras,
      };

      logger.debug(`🔍 Search intent captured: engine=${parsed.engine}, query=${parsed.query || '(hidden)'}`, {
        engine: parsed.engine,
        query: parsed.query,
        landingPath: req.originalUrl,
      });
    }
  } catch (err) {
    // Intent capture must NEVER break request processing
    logger.error('Search intent capture error (non-fatal)', { error: err.message });
    req.searchContext = null;
    req.searchIntentPayload = null;
  }

  next();
}

module.exports = { captureSearchIntent };
