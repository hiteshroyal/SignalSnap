/**
 * SignalSnap – Tracking Pixel (snap.js)
 * Lightweight (<5KB), async, non-blocking visitor tracking.
 * 
 * SAFETY: Entire script is wrapped in try/catch to ensure it NEVER breaks the host page.
 */
(function () {
  'use strict';

  try {
    // ── Config ──────────────────────────────────────────
    var SCRIPT    = document.currentScript || document.querySelector('script[data-api-key]');
    var API_KEY   = SCRIPT && SCRIPT.getAttribute('data-api-key');
    var ENDPOINT  = (SCRIPT && SCRIPT.getAttribute('data-endpoint')) || (SCRIPT && SCRIPT.src.replace(/\/snap\.js.*$/, '')) || '';
    var PIXEL_URL = ENDPOINT + '/api/pixel';

    // Cookie names shared with main app
    var SESSION_COOKIE = 'snap_sid'; // Changed to match CookieConsent.jsx ss_sid -> snap_sid
    var CONSENT_COOKIE = 'snap_consent';
    var VISITOR_COOKIE = '_ss_vid';
    var COOKIE_DAYS    = 365;

    // ── Helpers ─────────────────────────────────────────
    function getCookie(name) {
      try {
        var match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
        return match ? match[2] : null;
      } catch (e) { return null; }
    }

    function setCookie(name, value, days) {
      try {
        var expires = '';
        if (days) {
          var d = new Date();
          d.setTime(d.getTime() + days * 24 * 60 * 60 * 1000);
          expires = '; expires=' + d.toUTCString();
        }
        document.cookie = name + '=' + value + expires + '; path=/; SameSite=Lax';
      } catch (e) {}
    }

    function uuid() {
      try {
        if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
          var r = (Math.random() * 16) | 0;
          return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
        });
      } catch (e) { return 'fallback-' + Date.now(); }
    }

    // ── Consent Check ───────────────────────────────────
    function hasConsent() {
      var consent = getCookie(CONSENT_COOKIE);
      // If snap_consent cookie is explicitly 'false', return false
      // If it's missing, we assume no consent yet (opt-in approach)
      return consent === 'true';
    }

    // ── Session & Visitor ───────────────────────────────
    var visitorId = getCookie(VISITOR_COOKIE);
    var isReturn  = !!visitorId;

    // Only set visitor/session IDs if not opted out or if needed for basic ops
    // But we'll follow the "skip tracking" rule
    if (!visitorId && hasConsent()) {
      visitorId = uuid();
      setCookie(VISITOR_COOKIE, visitorId, COOKIE_DAYS);
    }

    var sessionId = getCookie(SESSION_COOKIE);
    if (!sessionId && hasConsent()) {
      sessionId = uuid();
      setCookie(SESSION_COOKIE, sessionId, 7);
    }

    // ── Send Event (non-blocking) ───────────────────────
    function sendEvent(type, meta) {
      try {
        // SAFETY: Only send if consent is explicitly granted
        if (!hasConsent()) return;
        if (!API_KEY) return;

        var payload = JSON.stringify({
          type:      type,
          url:       window.location.href,
          sessionId: sessionId || getCookie(SESSION_COOKIE),
          consent:   true, // Explicitly tell backend we have consent
          metadata:  Object.assign({ 
            page: window.location.pathname, 
            visitorId: visitorId || getCookie(VISITOR_COOKIE) 
          }, meta || {}),
          apiKey:    API_KEY,
        });

        if (navigator.sendBeacon) {
          var blob = new Blob([payload], { type: 'application/json' });
          navigator.sendBeacon(PIXEL_URL, blob);
        } else {
          var xhr = new XMLHttpRequest();
          xhr.open('POST', PIXEL_URL, true);
          xhr.setRequestHeader('Content-Type', 'application/json');
          xhr.send(payload);
        }
      } catch (err) {
        console.warn('SignalSnap tracking failed (silent):', err.message);
      }
    }

    // ── Auto-trackers ──────────────────────────────────
    function trackPageView() {
      var type = 'PAGE_VIEW';
      var path = window.location.pathname.toLowerCase();
      if (path.indexOf('pricing') !== -1 || path.indexOf('plans') !== -1) {
        type = 'PRICING_VIEW';
      }
      sendEvent(type, { title: document.title, referrer: document.referrer || null });
    }

    function trackReturnVisit() {
      if (isReturn) sendEvent('RETURN_VISIT', { previousVisitor: true });
    }

    function trackClicks() {
      document.addEventListener('click', function (e) {
        try {
          var el = e.target.closest('a, button, [role="button"], input[type="submit"]');
          if (!el) return;

          if (el.tagName === 'A' && el.href && el.href.indexOf('mailto:') === 0) {
            sendEvent('EMAIL_CLICK', {
              email:   el.href.replace('mailto:', '').split('?')[0],
              text:    (el.innerText || '').substring(0, 100),
            });
            return;
          }

          var text = ((el.innerText || el.value || '') + ' ' + (el.className || '')).toLowerCase();
          if (text.indexOf('demo') !== -1 || text.indexOf('book') !== -1 || text.indexOf('schedule') !== -1) {
            sendEvent('DEMO_REQUEST', {
              text:    (el.innerText || el.value || '').substring(0, 100),
              element: el.tagName,
            });
            return;
          }

          if (el.tagName === 'BUTTON' || el.tagName === 'A' || el.getAttribute('role') === 'button') {
            sendEvent('BUTTON_CLICK', {
              text:    (el.innerText || el.value || '').substring(0, 100),
              element: el.tagName,
              href:    el.href || null,
            });
          }
        } catch (e) {}
      }, true);
    }

    function trackForms() {
      document.addEventListener('submit', function (e) {
        try {
          var form   = e.target;
          var inputs = form.querySelectorAll('input[type="email"], input[name*="email"]');
          var email  = (inputs.length > 0 && inputs[0].value) ? inputs[0].value : null;

          sendEvent('FORM_SUBMIT', {
            action:  form.action || window.location.href,
            method:  form.method || 'GET',
            email:   email,
            formId:  form.id || null,
          });
        } catch (e) {}
      }, true);
    }

    function trackSpaNavigation() {
      try {
        var origPush    = history.pushState;
        var origReplace = history.replaceState;

        history.pushState = function () {
          origPush.apply(this, arguments);
          setTimeout(trackPageView, 100);
        };
        history.replaceState = function () {
          origReplace.apply(this, arguments);
          setTimeout(trackPageView, 100);
        };
        window.addEventListener('popstate', function () {
          setTimeout(trackPageView, 100);
        });
      } catch (e) {}
    }

    // ── Initialize ─────────────────────────────────────
    function init() {
      try {
        trackPageView();
        trackReturnVisit();
        trackClicks();
        trackForms();
        trackSpaNavigation();
      } catch (e) {}
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }

  } catch (globalErr) {
    console.error('SignalSnap Critical Error (snap.js):', globalErr.message);
  }
})();
