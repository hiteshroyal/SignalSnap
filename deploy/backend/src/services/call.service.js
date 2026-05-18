const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const getCallRecommendation = (lead) => {
  const score = lead.score;
  const status = lead.status;
  const aiExplanation = lead.aiScoreExplanation;

  if (score >= 80 || status === 'HOT') {
    return {
      priority: 'HIGH',
      recommendation: 'Call immediately – high intent detected',
      reason: aiExplanation?.explanation || 'High engagement session detected',
    };
  } else if (score >= 50 || status === 'ACTIVE') {
    return {
      priority: 'MEDIUM',
      recommendation: 'Follow up soon',
      reason: 'Steady engagement and repeated visits',
    };
  } else {
    return {
      priority: 'LOW',
      recommendation: 'Low priority – monitor',
      reason: 'Lead is still in early exploration phase',
    };
  }
};

const getWhatsAppMessage = (lead) => {
  const name = lead.name || 'there';
  const score = lead.score;
  const events = lead.signalEvents || [];
  
  const hasPricingView = events.some(e => e.type === 'PRICING_VIEW');
  const hasDemoRequest = events.some(e => e.type === 'DEMO_REQUEST');

  if (hasPricingView) {
    return `Hi ${name}, I noticed you were exploring our pricing page. Happy to help you get started with SignalSnap!`;
  } else if (hasDemoRequest) {
    return `Hi ${name}, saw your demo request for SignalSnap! When would be a good time for a quick walkthrough?`;
  } else if (score >= 80) {
    return `Hi ${name}, I saw your high interest in our platform — let me know if you need any assistance getting set up.`;
  } else {
    return `Hi ${name}, thanks for visiting SignalSnap! Let me know if I can help you with anything.`;
  }
};

const logOutreachAction = async (leadId, type, userId, organizationId) => {
  try {
    return await prisma.signalEvent.create({
      data: {
        leadId,
        type,
        metadata: {
          userId,
          action: type.toLowerCase(),
          timestamp: new Date().toISOString()
        }
      }
    });
  } catch (err) {
    console.error(`Prisma client ${type} log failed, trying raw query:`, err.message);
    const { v4: uuidv4 } = require('uuid');
    const id = uuidv4();
    await prisma.$executeRawUnsafe(
      `INSERT INTO signal_events (id, "leadId", type, metadata, timestamp) 
       VALUES ($1, $2, $3, $4, NOW())`,
      id,
      leadId,
      type,
      JSON.stringify({ userId, action: type.toLowerCase() })
    );
    return { id, leadId, type };
  }
};

const logCallAttempt = (leadId, userId, organizationId) => 
  logOutreachAction(leadId, 'CALL_INITIATED', userId, organizationId);

const logWhatsAppSent = (leadId, userId, organizationId) => 
  logOutreachAction(leadId, 'WHATSAPP_SENT', userId, organizationId);

module.exports = {
  getCallRecommendation,
  getWhatsAppMessage,
  logCallAttempt,
  logWhatsAppSent
};
