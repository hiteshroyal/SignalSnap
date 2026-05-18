/**
 * searchReferrer.js — Production-Grade Search Referrer Parser
 *
 * Extracts search engine, query, page number, search type, and extras
 * from the HTTP Referer header. Google strips the query (Referrer-Policy: origin),
 * so result.query will be null for Google visitors — enriched later via GSC.
 *
 * Supported engines: Bing, Yahoo, Yandex, Ecosia, DuckDuckGo, Baidu, Naver, Google.
 */

const ENGINES = [
  { name: 'Bing',        host: 'bing.com',          q: 'q',    page: 'first',  extras: ['qs', 'form'] },
  { name: 'Yahoo',       host: 'search.yahoo.com',  q: 'p',    page: 'b',      extras: [] },
  { name: 'Yandex',      host: 'yandex.',           q: 'text', page: 'p',      extras: ['lr'] },
  { name: 'Ecosia',      host: 'ecosia.org',        q: 'q',    page: 'p',      extras: [] },
  { name: 'DuckDuckGo',  host: 'duckduckgo.com',    q: 'q',    page: null,     extras: [] },
  { name: 'Baidu',       host: 'baidu.com',         q: 'wd',   page: 'pn',     extras: [] },
  { name: 'Naver',       host: 'search.naver.com',  q: 'query', page: 'start', extras: [] },
  // Google must come last — it never leaks the query, but we still tag the engine
  { name: 'Google',      host: 'google.',           q: null,   page: null,     extras: [] },
];

/**
 * Parse a referrer URL and extract search context.
 *
 * @param {string} referrer - The raw Referer header value
 * @returns {object|null} Parsed search context, or null if not from a search engine
 *
 * Return shape:
 * {
 *   engine:     string,       // 'Bing' | 'Google' | ...
 *   query:      string|null,  // The search query (null for Google)
 *   page:       number,       // SERP page number (1-based)
 *   searchType: string,       // 'web' | 'image' | 'video' | 'news'
 *   rawUrl:     string,       // Original referrer URL
 *   extras:     object,       // Engine-specific params (e.g. Bing 'form')
 * }
 */
function parseSearchReferrer(referrer) {
  if (!referrer) return null;

  let url;
  try {
    url = new URL(referrer);
  } catch {
    return null;
  }

  const host = url.hostname.toLowerCase();

  for (const engine of ENGINES) {
    if (!host.includes(engine.host)) continue;

    const result = {
      engine:     engine.name,
      query:      null,
      page:       1,
      searchType: 'web',
      rawUrl:     referrer,
      extras:     {},
    };

    // Extract query parameter (if engine exposes it)
    if (engine.q && url.searchParams.has(engine.q)) {
      const raw = url.searchParams.get(engine.q).trim();
      if (raw.length > 0) {
        result.query = raw;
      }
    }

    // Extract SERP page number
    if (engine.page) {
      const p = parseInt(url.searchParams.get(engine.page), 10);
      if (!isNaN(p) && p > 0) {
        result.page = engine.name === 'Bing' ? Math.ceil(p / 10) : p;
      }
    }

    // Engine-specific extras
    for (const param of engine.extras) {
      if (url.searchParams.has(param)) {
        result.extras[param] = url.searchParams.get(param);
      }
    }

    // Detect search type from subdomain / path
    if (host.startsWith('images.') || url.pathname.includes('/images')) {
      result.searchType = 'image';
    } else if (host.startsWith('video.') || url.pathname.includes('/videos') || url.pathname.includes('/video')) {
      result.searchType = 'video';
    } else if (url.pathname.includes('/news')) {
      result.searchType = 'news';
    } else if (url.pathname.includes('/maps')) {
      result.searchType = 'maps';
    } else if (url.pathname.includes('/shopping')) {
      result.searchType = 'shopping';
    }

    return result;
  }

  return null; // Not a recognized search engine
}

/**
 * Convenience: check if a referrer is from organic search
 */
function isOrganicSearch(referrer) {
  return parseSearchReferrer(referrer) !== null;
}

/**
 * Quick check: does this referrer come from Google?
 */
function isGoogleReferrer(referrer) {
  if (!referrer) return false;
  try {
    const host = new URL(referrer).hostname.toLowerCase();
    return host.includes('google.');
  } catch {
    return false;
  }
}

module.exports = { parseSearchReferrer, isOrganicSearch, isGoogleReferrer, ENGINES };
