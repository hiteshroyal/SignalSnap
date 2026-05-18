/**
 * signalsnap-edge-worker.js — Cloudflare Worker for Edge Referrer Capture
 *
 * Deploy this as a Cloudflare Worker in front of the customer's site.
 * It intercepts HTML responses and injects the referrer data into the page
 * as a base64-encoded payload. The main snap.js pixel reads this and includes
 * the referrer in its first event payload.
 *
 * This gives you server-side referrer access even on static sites (Vercel,
 * Netlify, GitHub Pages) where you can't run middleware.
 *
 * DEPLOYMENT:
 *   1. Create a Cloudflare Worker
 *   2. Paste this script
 *   3. Add a route that covers the customer's domain
 */

addEventListener('fetch', event => {
  event.respondWith(handleRequest(event.request));
});

async function handleRequest(req) {
  // Fetch the original response from the origin
  const res = await fetch(req);

  // Only modify HTML responses
  const contentType = res.headers.get('Content-Type') || '';
  if (!contentType.includes('text/html')) return res;

  // Extract referrer from the edge request
  const referrer = req.headers.get('Referer') || '';

  // Build payload: referrer + landing URL + timestamp
  const payload = {
    ref:  referrer,
    lurl: req.url,
    ts:   Date.now(),
  };

  // Base64-encode (safe for inline script)
  const encoded = btoa(JSON.stringify(payload));

  // Inject before </head> — snap.js will pick this up
  const script = `<script>window.__signalSnapRef='${encoded}';</script>`;
  const html = (await res.text()).replace('</head>', script + '</head>');

  // Copy headers but remove Content-Length (we've modified the body)
  const headers = new Headers(res.headers);
  headers.delete('Content-Length');

  return new Response(html, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}
