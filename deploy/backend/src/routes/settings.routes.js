/**
 * Settings Routes — SignalSnap v2
 * Per-org: API keys, notification prefs, scoring thresholds, pixel snippet
 */

const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { v4: uuidv4 } = require('uuid');
const { authenticate, requireRole } = require('../middleware/auth.middleware');
const { requireOrg } = require('../middleware/tenant.middleware');
const { invalidateRulesCache } = require('../services/scoring.service');
const logger = require('../utils/logger');

const router = express.Router();
const prisma = new PrismaClient();

router.use(authenticate, requireOrg);

// GET /api/settings — full org settings
router.get('/', async (req, res) => {
  try {
    const [org, orgSettings, pixel] = await Promise.all([
      prisma.organization.findUnique({
        where: { id: req.orgId },
        select: { id: true, name: true, slug: true, plan: true, leadCount: true, leadLimit: true },
      }),
      prisma.orgSettings.findUnique({ where: { organizationId: req.orgId } }),
      prisma.trackingPixel.findFirst({
        where: { organizationId: req.orgId },
        orderBy: { createdAt: 'asc' },
      }),
    ]);

    if (!org) return res.status(404).json({ error: 'Organization not found' });

    res.json({
      org,
      settings: orgSettings,
      pixel: pixel
        ? {
            id: pixel.id,
            name: pixel.name,
            domain: pixel.domain,
            apiKey: pixel.apiKey,
            isActive: pixel.isActive,
            snippet: generateSnippet(pixel.apiKey),
          }
        : null,
    });
  } catch (err) {
    logger.error('Settings fetch error', { error: err.message });
    res.status(500).json({ error: 'Failed to fetch settings' });
  }
});

// PUT /api/settings — update org settings
router.put('/', requireRole('ADMIN', 'MANAGER'), async (req, res) => {
  try {
    const {
      slackWebhookUrl,
      slackEnabled,
      emailEnabled,
      emailRecipients,
      hotLeadThreshold,
      aiScoringEnabled,
      aiScoringWeight,
    } = req.body;

    const settings = await prisma.orgSettings.upsert({
      where: { organizationId: req.orgId },
      create: {
        organizationId: req.orgId,
        slackWebhookUrl,
        slackEnabled: slackEnabled ?? false,
        emailEnabled: emailEnabled ?? true,
        emailRecipients,
        hotLeadThreshold: hotLeadThreshold ?? 75,
        aiScoringEnabled: aiScoringEnabled ?? true,
        aiScoringWeight: aiScoringWeight ?? 0.4,
      },
      update: {
        ...(slackWebhookUrl !== undefined && { slackWebhookUrl }),
        ...(slackEnabled !== undefined && { slackEnabled }),
        ...(emailEnabled !== undefined && { emailEnabled }),
        ...(emailRecipients !== undefined && { emailRecipients }),
        ...(hotLeadThreshold !== undefined && { hotLeadThreshold }),
        ...(aiScoringEnabled !== undefined && { aiScoringEnabled }),
        ...(aiScoringWeight !== undefined && { aiScoringWeight }),
      },
    });

    // Invalidate scoring cache if AI weight changed
    if (aiScoringEnabled !== undefined || aiScoringWeight !== undefined) {
      invalidateRulesCache(req.orgId);
    }

    res.json({ settings });
  } catch (err) {
    logger.error('Settings update error', { error: err.message });
    res.status(500).json({ error: 'Failed to update settings' });
  }
});

// POST /api/settings/api-key/rotate — generate new pixel API key
router.post('/api-key/rotate', requireRole('ADMIN'), async (req, res) => {
  try {
    const pixel = await prisma.trackingPixel.findFirst({
      where: { organizationId: req.orgId },
    });

    if (!pixel) {
      return res.status(404).json({ error: 'No tracking pixel found' });
    }

    const newApiKey = `snap_${uuidv4().replace(/-/g, '')}`;

    const updated = await prisma.trackingPixel.update({
      where: { id: pixel.id },
      data: { apiKey: newApiKey },
    });

    res.json({
      apiKey: updated.apiKey,
      snippet: generateSnippet(updated.apiKey),
    });
  } catch (err) {
    logger.error('API key rotation error', { error: err.message });
    res.status(500).json({ error: 'Failed to rotate API key' });
  }
});

// Helper: generate installation snippet
function generateSnippet(apiKey) {
  const baseUrl = process.env.BACKEND_URL || 'http://localhost:4000';
  return `<!-- SignalSnap Tracking Pixel -->
<script>
  (function(s,n,a,p){
    s.SignalSnap=s.SignalSnap||{};
    s.SignalSnap.apiKey="${apiKey}";
    var el=n.createElement(a);
    el.async=1;el.src=p;
    n.head.appendChild(el);
  })(window,document,'script','${baseUrl}/snap.js');
</script>`;
}

module.exports = router;
