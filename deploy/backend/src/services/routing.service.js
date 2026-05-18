const { PrismaClient } = require('@prisma/client');
const { sendNotification } = require('./notification.service');
const { broadcastEvent } = require('../websocket/ws.server');

const prisma = new PrismaClient();

// Track round-robin index in memory
// In production, persist this in Redis for multi-instance support
let roundRobinIndex = 0;

const HOT_SCORE_THRESHOLD = parseInt(process.env.HOT_SCORE_THRESHOLD || '75', 10);

/**
 * Route a lead to a sales rep.
 * Called after scoring when a lead crosses the threshold.
 * 
 * @param {string} leadId
 * @param {number} score
 * @param {string} reason - Why routing was triggered
 */
const routeLead = async (leadId, score, reason = 'score_threshold') => {
  try {
    // Only route leads above the hot threshold
    if (score < HOT_SCORE_THRESHOLD) return null;

    // Check if already assigned
    const existing = await prisma.assignment.findUnique({ where: { leadId } });
    if (existing) return existing;

    // Get active SDR users for round-robin assignment
    const sdrs = await prisma.user.findMany({
      where: { role: { in: ['SDR', 'MANAGER'] }, isActive: true },
      select: { id: true, name: true, email: true },
      orderBy: { createdAt: 'asc' },
    });

    if (sdrs.length === 0) {
      console.warn('⚠️  No active SDRs available for routing');
      return null;
    }

    // Round-robin selection
    const assignedUser = sdrs[roundRobinIndex % sdrs.length];
    roundRobinIndex++;

    const assignment = await prisma.assignment.create({
      data: {
        leadId,
        userId: assignedUser.id,
        reason,
      },
      include: {
        lead: { include: { enrichmentResult: true } },
        user: { select: { id: true, name: true, email: true } },
      },
    });

    console.log(`📤 Lead ${leadId} (score: ${score}) assigned to ${assignedUser.name} via ${reason}`);

    // Send notification (async, non-blocking)
    sendNotification({
      type: 'SLACK',
      leadId,
      userId: assignedUser.id,
      payload: {
        lead: assignment.lead,
        assignedTo: assignedUser,
        score,
        reason,
      },
    }).catch((err) => console.error('Notification error (non-fatal):', err.message));

    // Broadcast assignment to WebSocket clients
    broadcastEvent('lead_assigned', {
      leadId,
      assignedTo: assignedUser,
      score,
      reason,
    });

    return assignment;
  } catch (err) {
    console.error('Routing error (non-fatal):', err.message);
    return null;
  }
};

/**
 * Re-route a lead if their score changes significantly
 */
const rerouteLead = async (leadId, newScore) => {
  try {
    const existing = await prisma.assignment.findUnique({ where: { leadId } });

    // If not yet assigned and score is now high enough, assign now
    if (!existing && newScore >= HOT_SCORE_THRESHOLD) {
      return routeLead(leadId, newScore, 'score_threshold');
    }

    return null;
  } catch (err) {
    console.error('Re-routing error (non-fatal):', err.message);
    return null;
  }
};

module.exports = { routeLead, rerouteLead };
