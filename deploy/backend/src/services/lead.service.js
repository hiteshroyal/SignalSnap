/**
 * Lead Service — SignalSnap v2
 * Org-scoped pipeline with usage limit enforcement.
 */

const { PrismaClient } = require('@prisma/client');
const { enrichByIp, enrichByEmail } = require('./enrichment.service');
const { updateLeadScore } = require('./scoring.service');
const { rerouteLead } = require('./routing.service');
const { broadcastEvent } = require('../websocket/ws.server');
const logger = require('../utils/logger');

const prisma = new PrismaClient();

/**
 * Check if an org has hit its lead limit (FREE plan = 100 leads)
 */
const checkUsageLimit = async (organizationId) => {
  if (!organizationId) return { allowed: true };

  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: { plan: true, leadCount: true, leadLimit: true, name: true },
  });

  if (!org) return { allowed: true };
  if (org.plan === 'PRO' || org.leadLimit === -1) return { allowed: true };
  if (org.leadCount >= org.leadLimit) {
    return {
      allowed: false,
      reason: `Lead limit reached (${org.leadCount}/${org.leadLimit}). Upgrade to Pro for unlimited leads.`,
      plan: org.plan,
    };
  }
  return { allowed: true };
};

/**
 * Find or create a lead — scoped to organizationId
 */
const findOrCreateLead = async (eventData, organizationId) => {
  const { email, ip, sessionId } = eventData;

  // Try to find existing lead within the same org
  if (email) {
    const existing = await prisma.lead.findFirst({
      where: { email, organizationId: organizationId || null },
    });
    if (existing) return { lead: existing, isNew: false };
  }

  if (ip) {
    const byIp = await prisma.lead.findFirst({
      where: { ip, organizationId: organizationId || null },
      orderBy: { createdAt: 'desc' },
    });
    if (byIp) return { lead: byIp, isNew: false };
  }

  if (sessionId) {
    const bySession = await prisma.lead.findFirst({
      where: { sessionId, organizationId: organizationId || null },
      orderBy: { createdAt: 'desc' },
    });
    if (bySession) return { lead: bySession, isNew: false };
  }

  // Check usage limit before creating
  const { allowed, reason } = await checkUsageLimit(organizationId);
  if (!allowed) {
    const err = new Error(reason);
    err.status = 402;
    throw err;
  }

  // Create new lead
  const newLead = await prisma.lead.create({
    data: {
      email: email || null,
      ip: ip || null,
      sessionId: sessionId || null,
      source: 'pixel',
      organizationId: organizationId || null,
    },
  });

  // Increment org lead count
  if (organizationId) {
    await prisma.organization.update({
      where: { id: organizationId },
      data: { leadCount: { increment: 1 } },
    }).catch(() => {}); // Non-fatal
  }

  return { lead: newLead, isNew: true };
};

/**
 * Full pipeline: dedup → store → enrich → score → route → broadcast
 */
const processPixelEvent = async (eventData, organizationId) => {
  const { type, url, ip, sessionId, email, metadata, userAgent } = eventData;

  try {
    const { lead, isNew } = await findOrCreateLead({ email, ip, sessionId }, organizationId);

    // Store signal event
    await prisma.signalEvent.create({
      data: {
        leadId: lead.id,
        type,
        url: url || null,
        sessionId: sessionId || null,
        ip: ip || null,
        userAgent: userAgent || null,
        metadata: metadata || {},
        timestamp: new Date(),
      },
    });

    // Enrichment (async, non-blocking)
    if (isNew || !(await prisma.enrichmentResult.findUnique({ where: { leadId: lead.id } }))) {
      runEnrichment(lead, email, ip).catch((err) =>
        logger.error('Enrichment pipeline error (non-fatal)', { error: err.message })
      );
    }

    // Score (now org-aware for AI weight)
    const { lead: updatedLead, score } = await updateLeadScore(lead.id, organizationId);

    // Route if hot
    await rerouteLead(lead.id, score);

    // Broadcast real-time update
    broadcastEvent('lead_update', {
      leadId: lead.id,
      score,
      status: updatedLead.status,
      email: updatedLead.email,
      name: updatedLead.name,
      isNew,
      eventType: type,
      organizationId,
    });

    broadcastEvent('score_change', { leadId: lead.id, score, organizationId });

    return updatedLead;
  } catch (err) {
    if (err.status === 402) throw err; // Re-throw limit errors
    logger.error('processPixelEvent error', { error: err.message });
    throw err;
  }
};

/**
 * Run enrichment async
 */
const runEnrichment = async (lead, email, ip) => {
  try {
    const [ipData, emailData] = await Promise.all([
      ip ? enrichByIp(ip) : null,
      email ? enrichByEmail(email) : null,
    ]);

    const merged = {
      ...(ipData || {}),
      ...(emailData || {}),
      confidence: Math.max(ipData?.confidence || 0, emailData?.confidence || 0),
    };

    if (!merged.company && !merged.domain) return;

    await prisma.enrichmentResult.upsert({
      where: { leadId: lead.id },
      create: {
        leadId: lead.id,
        company: merged.company,
        domain: merged.domain,
        industry: merged.industry,
        location: merged.location,
        city: merged.city,
        country: merged.country,
        timezone: merged.timezone,
        confidence: merged.confidence,
        rawData: merged.rawData,
      },
      update: {
        company: merged.company,
        domain: merged.domain,
        industry: merged.industry,
        location: merged.location,
        confidence: merged.confidence,
      },
    });

    // Auto-name lead from email
    if (email && !lead.name) {
      const nameFromEmail = email
        .split('@')[0]
        .replace(/[._-]/g, ' ')
        .split(' ')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
      await prisma.lead.update({
        where: { id: lead.id },
        data: { name: nameFromEmail },
      });
    }

    broadcastEvent('lead_enriched', {
      leadId: lead.id,
      company: merged.company,
      domain: merged.domain,
    });
  } catch (err) {
    logger.error('Enrichment run error (non-fatal)', { error: err.message });
  }
};

module.exports = { processPixelEvent, findOrCreateLead, checkUsageLimit };
