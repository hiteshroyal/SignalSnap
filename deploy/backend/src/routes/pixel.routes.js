const express = require('express');
const cors = require('cors');
const { z } = require('zod');
const { enqueuePixelEvent } = require('../services/queue.service');
const { broadcastEvent } = require('../websocket/ws.server');

const router = express.Router();

// Allow cross-origin pixel requests
router.use(cors({ origin: '*', methods: ['POST', 'OPTIONS'] }));

const pixelSchema = z.object({
  type: z.enum(['PAGE_VIEW', 'BUTTON_CLICK', 'FORM_SUBMIT', 'EMAIL_CLICK', 'RETURN_VISIT', 'PRICING_VIEW', 'DEMO_REQUEST']),
  url: z.string().url().optional(),
  sessionId: z.string().optional(),
  email: z.string().email().optional().nullable(),
  metadata: z.record(z.any()).optional(),
  apiKey: z.string().optional(),
  consent: z.boolean().optional(),
});

/**
 * POST /api/pixel
 * Accept tracking events from snap.js — must respond in <200ms
 * Heavy processing is deferred to Redis queue
 */
router.post('/', async (req, res) => {
  const startTime = Date.now();

  // Immediate 200 response — never block the client
  const respondFast = () => {
    res.set('Access-Control-Allow-Origin', '*');
    res.status(200).json({ ok: true, ts: Date.now() });
  };

  try {
    const result = pixelSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({ error: 'Invalid event payload' });
    }

    const eventData = {
      ...result.data,
      ip: req.ip || req.headers['x-forwarded-for']?.split?.(',')?. [0]?.trim?.(),
      userAgent: req.headers['user-agent'],
      receivedAt: new Date().toISOString(),
    };

    // Ignore events if consent is explicitly false (but still respond 200)
    if (eventData.consent === false) {
      return respondFast();
    }

    // Respond immediately before async work
    respondFast();

    // Enqueue async processing (non-blocking)
    await enqueuePixelEvent(eventData);

    // Broadcast raw event to WebSocket clients
    broadcastEvent('new_event', {
      type: eventData.type,
      url: eventData.url,
      ip: eventData.ip,
      sessionId: eventData.sessionId,
      timestamp: eventData.receivedAt,
    });

    const elapsed = Date.now() - startTime;
    if (elapsed > 200) {
      console.warn(`⚠️  Pixel response took ${elapsed}ms (target: <200ms)`);
    }
  } catch (err) {
    console.error('Pixel ingestion error:', err);
    // Don't crash — pixel errors must be silent to client
    if (!res.headersSent) {
      respondFast();
    }
  }
});

module.exports = router;
