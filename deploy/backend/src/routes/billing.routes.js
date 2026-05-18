/**
 * Billing Routes — SignalSnap v2
 * Stripe checkout + webhook + status
 */

const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate } = require('../middleware/auth.middleware');
const { requireOrg } = require('../middleware/tenant.middleware');
const { createCheckoutSession, handleWebhook } = require('../services/stripe.service');
const logger = require('../utils/logger');

const router = express.Router();
const prisma = new PrismaClient();

// GET /api/billing/status — current plan and usage
router.get('/status', authenticate, requireOrg, async (req, res) => {
  try {
    const org = await prisma.organization.findUnique({
      where: { id: req.orgId },
      select: {
        id: true, name: true, plan: true,
        leadCount: true, leadLimit: true,
        stripeCustomerId: true, stripeSubscriptionId: true,
      },
    });

    if (!org) return res.status(404).json({ error: 'Organization not found' });

    res.json({
      plan: org.plan,
      leadCount: org.leadCount,
      leadLimit: org.leadLimit,
      isUnlimited: org.leadLimit === -1,
      usagePercent: org.leadLimit > 0 ? Math.round((org.leadCount / org.leadLimit) * 100) : 0,
      hasSubscription: !!org.stripeSubscriptionId,
    });
  } catch (err) {
    logger.error('Billing status error', { error: err.message });
    res.status(500).json({ error: 'Failed to fetch billing status' });
  }
});

// POST /api/billing/checkout — create Stripe checkout session
router.post('/checkout', authenticate, requireOrg, async (req, res) => {
  try {
    const { plan = 'PRO' } = req.body;
    const org = await prisma.organization.findUnique({ where: { id: req.orgId } });
    
    if (!org) return res.status(404).json({ error: 'Organization not found' });

    if (org.plan === plan) {
      return res.status(400).json({ error: `Already on ${plan} plan` });
    }

    const returnUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const session = await createCheckoutSession(org, plan, returnUrl);

    res.json(session);
  } catch (err) {
    logger.error('Checkout session error', { error: err.message });
    res.status(500).json({ error: 'Failed to create checkout session' });
  }
});

// POST /api/billing/webhook — Stripe webhook (raw body required)
router.post(
  '/webhook',
  express.raw({ type: 'application/json' }),
  async (req, res) => {
    const signature = req.headers['stripe-signature'];
    try {
      const result = await handleWebhook(req.body, signature, prisma);
      res.json(result);
    } catch (err) {
      logger.error('Stripe webhook error', { error: err.message });
      res.status(400).json({ error: err.message });
    }
  }
);

module.exports = router;
