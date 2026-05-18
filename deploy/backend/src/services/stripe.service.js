/**
 * Stripe Billing Service — SignalSnap v2
 * Handles PRO and ENTERPRISE plan subscriptions.
 */

const logger = require('../utils/logger');

let stripe = null;

const getStripe = () => {
  if (stripe) return stripe;
  if (!process.env.STRIPE_SECRET_KEY) {
    logger.warn('Stripe: STRIPE_SECRET_KEY not set — billing in mock mode');
    return null;
  }
  stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
  return stripe;
};

const PRO_PRICE_ID = process.env.STRIPE_PRO_PRICE_ID || 'price_pro_test';
const ENTERPRISE_PRICE_ID = process.env.STRIPE_ENTERPRISE_PRICE_ID || 'price_enterprise_test';

/**
 * Create a Stripe Checkout session for upgrading
 */
const createCheckoutSession = async (org, plan, returnUrl) => {
  const client = getStripe();
  const priceId = plan === 'ENTERPRISE' ? ENTERPRISE_PRICE_ID : PRO_PRICE_ID;

  if (!client || !process.env.STRIPE_SECRET_KEY) {
    // Mock mode — return a fake session
    return {
      mock: true,
      url: `${returnUrl}/billing-success?session_id=mock_session_${Date.now()}&plan=${plan}`,
    };
  }

  let customerId = org.stripeCustomerId;

  // Create Stripe customer if not exists
  if (!customerId) {
    const customer = await client.customers.create({
      name: org.name,
      metadata: { organizationId: org.id },
    });
    customerId = customer.id;
  }

  const session = await client.checkout.sessions.create({
    customer: customerId,
    mode: 'subscription',
    payment_method_types: ['card'],
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${returnUrl}/billing-success?session_id={CHECKOUT_SESSION_ID}&plan=${plan}`,
    cancel_url: `${returnUrl}/billing-cancel`,
    metadata: { 
      organizationId: org.id,
      plan: plan
    },
  });

  return { url: session.url };
};

/**
 * Handle incoming Stripe webhook events
 */
const handleWebhook = async (rawBody, signature, prisma) => {
  const client = getStripe();
  if (!client) return { received: true, mock: true };

  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    logger.warn('Stripe: STRIPE_WEBHOOK_SECRET not set');
    return { received: true };
  }

  let event;
  try {
    event = client.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    logger.error('Stripe webhook signature verification failed', { error: err.message });
    throw new Error(`Webhook Error: ${err.message}`);
  }

  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object;
      const orgId = session.metadata?.organizationId;
      const plan = session.metadata?.plan || 'PRO';
      
      if (orgId) {
        await prisma.organization.update({
          where: { id: orgId },
          data: {
            plan: plan,
            leadLimit: -1, // Unlimited for both PRO and ENTERPRISE
            stripeCustomerId: session.customer,
            stripeSubscriptionId: session.subscription,
          },
        });
        logger.info(`Org upgraded to ${plan}`, { orgId });
      }
      break;
    }
    case 'customer.subscription.deleted': {
      const subscription = event.data.object;
      const orgs = await prisma.organization.findMany({
        where: { stripeSubscriptionId: subscription.id },
      });
      for (const org of orgs) {
        await prisma.organization.update({
          where: { id: org.id },
          data: { plan: 'FREE', leadLimit: 100 },
        });
        logger.info('Org downgraded to FREE (subscription cancelled)', { orgId: org.id });
      }
      break;
    }
    default:
      logger.debug('Unhandled Stripe event', { type: event.type });
  }

  return { received: true };
};

module.exports = { createCheckoutSession, handleWebhook };
