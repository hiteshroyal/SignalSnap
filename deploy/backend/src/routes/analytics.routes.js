const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate } = require('../middleware/auth.middleware');

const router = express.Router();
const prisma = new PrismaClient();

router.use(authenticate);

/**
 * GET /api/analytics
 * Returns dashboard analytics data
 */
router.get('/', async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const daysNum = Math.min(parseInt(days, 10), 90);
    const since = new Date(Date.now() - daysNum * 24 * 60 * 60 * 1000);

    // Visits over time (grouped by day)
    const eventsGrouped = await prisma.$queryRaw`
      SELECT 
        DATE_TRUNC('day', timestamp) as day,
        COUNT(*) as event_count,
        COUNT(DISTINCT "sessionId") as sessions
      FROM signal_events
      WHERE timestamp >= ${since}
      GROUP BY DATE_TRUNC('day', timestamp)
      ORDER BY day ASC
    `;

    // Lead creation over time
    const leadsGrouped = await prisma.$queryRaw`
      SELECT 
        DATE_TRUNC('day', "createdAt") as day,
        COUNT(*) as lead_count,
        AVG(score) as avg_score
      FROM leads
      WHERE "createdAt" >= ${since}
      GROUP BY DATE_TRUNC('day', "createdAt")
      ORDER BY day ASC
    `;

    // Event type breakdown
    const eventTypes = await prisma.signalEvent.groupBy({
      by: ['type'],
      where: { timestamp: { gte: since } },
      _count: { type: true },
    });

    // Lead status distribution
    const statusDistribution = await prisma.lead.groupBy({
      by: ['status'],
      _count: { status: true },
    });

    // Score distribution buckets
    const [score0_25, score26_50, score51_75, score76_100] = await Promise.all([
      prisma.lead.count({ where: { score: { gte: 0, lte: 25 } } }),
      prisma.lead.count({ where: { score: { gte: 26, lte: 50 } } }),
      prisma.lead.count({ where: { score: { gte: 51, lte: 75 } } }),
      prisma.lead.count({ where: { score: { gte: 76, lte: 100 } } }),
    ]);

    // Top companies by lead count
    const topCompanies = await prisma.enrichmentResult.groupBy({
      by: ['company'],
      where: { company: { not: null } },
      _count: { company: true },
      orderBy: { _count: { company: 'desc' } },
      take: 10,
    });

    // Recent activity (last 24h)
    const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const [recentEvents, recentLeads] = await Promise.all([
      prisma.signalEvent.count({ where: { timestamp: { gte: last24h } } }),
      prisma.lead.count({ where: { createdAt: { gte: last24h } } }),
    ]);

    res.json({
      period: { days: daysNum, since: since.toISOString() },
      visitsOverTime: eventsGrouped.map((r) => ({
        date: r.day,
        events: Number(r.event_count),
        sessions: Number(r.sessions),
      })),
      leadsOverTime: leadsGrouped.map((r) => ({
        date: r.day,
        leads: Number(r.lead_count),
        avgScore: Math.round(Number(r.avg_score) || 0),
      })),
      eventBreakdown: eventTypes.map((e) => ({
        type: e.type,
        count: e._count.type,
      })),
      statusDistribution: statusDistribution.map((s) => ({
        status: s.status,
        count: s._count.status,
      })),
      scoreDistribution: [
        { range: '0-25', count: score0_25 },
        { range: '26-50', count: score26_50 },
        { range: '51-75', count: score51_75 },
        { range: '76-100', count: score76_100 },
      ],
      topCompanies: topCompanies.map((c) => ({
        company: c.company,
        leads: c._count.company,
      })),
      summary: {
        recentEvents,
        recentLeads,
      },
    });
  } catch (err) {
    console.error('Analytics error:', err);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

module.exports = router;
