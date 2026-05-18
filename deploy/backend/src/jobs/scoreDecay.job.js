const cron = require('node-cron');
const { PrismaClient } = require('@prisma/client');
const { broadcastEvent } = require('../websocket/ws.server');

const prisma = new PrismaClient();

const INACTIVITY_HOURS = parseInt(process.env.SCORE_DECAY_THRESHOLD || '72', 10);
const DECAY_AMOUNT = 5; // Points to decay per run

/**
 * Score Decay Job
 * Runs daily at 2 AM UTC
 * Reduces score for leads with no recent activity
 */
const startScoreDecayJob = () => {
  // Run daily at 2 AM
  cron.schedule('0 2 * * *', async () => {
    console.log('⏰ Running score decay job...');
    await runDecay();
  });

  // Also run once at startup (after 5s delay to let DB initialize)
  setTimeout(async () => {
    console.log('⏰ Running initial score decay check...');
    await runDecay();
  }, 5000);

  console.log('✅ Score decay cron job scheduled (daily at 2 AM)');
};

const runDecay = async () => {
  try {
    const inactiveThreshold = new Date(Date.now() - INACTIVITY_HOURS * 60 * 60 * 1000);

    // Find leads with no events in the past N hours and score > 0
    const staleLeads = await prisma.lead.findMany({
      where: {
        score: { gt: 0 },
        status: { not: 'CONVERTED' },
        signalEvents: {
          none: {
            timestamp: { gte: inactiveThreshold },
          },
        },
      },
      select: { id: true, score: true, status: true },
    });

    if (staleLeads.length === 0) {
      console.log('✅ Score decay: no stale leads found');
      return;
    }

    console.log(`📉 Decaying scores for ${staleLeads.length} stale lead(s)...`);

    const decayPromises = staleLeads.map(async (lead) => {
      const newScore = Math.max(0, lead.score - DECAY_AMOUNT);

      // Determine new status based on decayed score
      let newStatus = lead.status;
      if (newScore < 20 && lead.status !== 'COLD') {
        newStatus = 'COLD';
      } else if (newScore < 50 && lead.status === 'HOT') {
        newStatus = 'ACTIVE';
      }

      await prisma.lead.update({
        where: { id: lead.id },
        data: { score: newScore, status: newStatus },
      });

      if (newScore !== lead.score) {
        broadcastEvent('score_change', {
          leadId: lead.id,
          score: newScore,
          reason: 'decay',
        });
      }
    });

    await Promise.allSettled(decayPromises);

    console.log(`✅ Score decay complete: ${staleLeads.length} leads updated`);
  } catch (err) {
    console.error('Score decay job error:', err);
  }
};

module.exports = { startScoreDecayJob, runDecay };
