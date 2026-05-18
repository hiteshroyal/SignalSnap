const express = require('express');
const { PrismaClient } = require('@prisma/client');

const router = express.Router();
const prisma = new PrismaClient();

/**
 * GET /track/click
 * Email click tracking — logs the event then 302 redirects
 */
router.get('/click', async (req, res) => {
  const { leadId, url, token } = req.query;

  // Fire-and-forget: never block the redirect
  (async () => {
    try {
      if (leadId) {
        // Verify lead exists
        const lead = await prisma.lead.findUnique({ where: { id: leadId } });
        if (lead) {
          await prisma.signalEvent.create({
            data: {
              leadId,
              type: 'EMAIL_CLICK',
              url: url || null,
              ip: req.ip || null,
              userAgent: req.headers['user-agent'] || null,
              metadata: { source: 'email', token: token || null },
              timestamp: new Date(),
            },
          });
        }
      }
    } catch (err) {
      console.error('Email click tracking error:', err);
    }
  })();

  // Redirect immediately
  const destination = url ? decodeURIComponent(url) : '/';
  res.redirect(302, destination);
});

module.exports = router;
