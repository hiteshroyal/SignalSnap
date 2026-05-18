const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate, requireRole } = require('../middleware/auth.middleware');
const { requireOrg } = require('../middleware/tenant.middleware');
const { getScoreBreakdown } = require('../services/scoring.service');
const { getCallRecommendation, getWhatsAppMessage, logCallAttempt, logWhatsAppSent } = require('../services/call.service');

const router = express.Router();
const prisma = new PrismaClient();

// All lead routes require auth + org
router.use(authenticate, requireOrg);


/**
 * GET /api/leads
 * Supports filters: score_min, score_max, status, company, search, page, limit
 */
router.get('/', async (req, res) => {
  try {
    const {
      score_min,
      score_max,
      status,
      company,
      search,
      page = 1,
      limit = 20,
      sort = 'createdAt',
      order = 'desc',
    } = req.query;

    const pageNum = parseInt(page, 10);
    const limitNum = Math.min(parseInt(limit, 10), 100);
    const skip = (pageNum - 1) * limitNum;

    const where = {
      organizationId: req.orgId,
      AND: [
        score_min !== undefined ? { score: { gte: parseInt(score_min, 10) } } : {},
        score_max !== undefined ? { score: { lte: parseInt(score_max, 10) } } : {},
        status ? { status } : {},
        company
          ? { enrichmentResult: { company: { contains: company, mode: 'insensitive' } } }
          : {},
        search
          ? {
              OR: [
                { email: { contains: search, mode: 'insensitive' } },
                { name: { contains: search, mode: 'insensitive' } },
                { enrichmentResult: { company: { contains: search, mode: 'insensitive' } } },
              ],
            }
          : {},
      ],
    };

    const validSortFields = ['score', 'createdAt', 'updatedAt'];
    const sortField = validSortFields.includes(sort) ? sort : 'createdAt';

    const [leads, total] = await Promise.all([
      prisma.lead.findMany({
        where,
        include: {
          enrichmentResult: true,
          assignment: { include: { user: { select: { id: true, name: true, email: true } } } },
          _count: { select: { signalEvents: true } },
        },
        orderBy: { [sortField]: order === 'asc' ? 'asc' : 'desc' },
        skip,
        take: limitNum,
      }),
      prisma.lead.count({ where }),
    ]);

    res.json({
      leads,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (err) {
    console.error('Get leads error:', err);
    res.status(500).json({ error: 'Failed to fetch leads' });
  }
});

/**
 * GET /api/leads/stats/summary
 * Must be defined BEFORE /:id
 */
router.get('/stats/summary', async (req, res) => {
  try {
    const [total, hot, active, newLeads, avgScore] = await Promise.all([
      prisma.lead.count({ where: { organizationId: req.orgId } }),
      prisma.lead.count({ where: { organizationId: req.orgId, status: 'HOT' } }),
      prisma.lead.count({ where: { organizationId: req.orgId, status: 'ACTIVE' } }),
      prisma.lead.count({ where: { organizationId: req.orgId, status: 'NEW' } }),
      prisma.lead.aggregate({ where: { organizationId: req.orgId }, _avg: { score: true } }),
    ]);

    res.json({
      total, hot, active,
      new: newLeads,
      avgScore: Math.round(avgScore._avg.score || 0),
    });
  } catch (err) {
    console.error('Stats error:', err);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

/**
 * GET /api/leads/:id/breakdown — AI score breakdown
 */
router.get('/:id/breakdown', async (req, res) => {
  try {
    const lead = await prisma.lead.findFirst({
      where: { id: req.params.id, organizationId: req.orgId },
    });
    if (!lead) return res.status(404).json({ error: 'Lead not found' });

    const result = await getScoreBreakdown(req.params.id, req.orgId);
    res.json(result);
  } catch (err) {
    console.error('Breakdown error:', err);
    res.status(500).json({ error: 'Failed to fetch score breakdown' });
  }
});

/**
 * GET /api/leads/:id
 */
router.get('/:id', async (req, res) => {
  try {
    const lead = await prisma.lead.findFirst({
      where: { id: req.params.id, organizationId: req.orgId },
      include: {
        enrichmentResult: true,
        aiScoreExplanation: true,
        signalEvents: { orderBy: { timestamp: 'desc' }, take: 100 },
        assignment: { include: { user: { select: { id: true, name: true, email: true, role: true } } } },
        notifications: { orderBy: { createdAt: 'desc' }, take: 10 },
      },
    });

    if (!lead) return res.status(404).json({ error: 'Lead not found' });
    
    // Add outreach recommendations
    const callRecommendation = getCallRecommendation(lead);
    const whatsappMessage = getWhatsAppMessage(lead);
    
    res.json({ ...lead, callRecommendation, whatsappMessage });
  } catch (err) {
    console.error('Get lead error:', err);
    res.status(500).json({ error: 'Failed to fetch lead' });
  }
});

/**
 * PATCH /api/leads/:id
 * Update lead status manually
 */
router.patch('/:id', async (req, res) => {
  try {
    const { status, name, email } = req.body;
    const validStatuses = ['NEW', 'ACTIVE', 'HOT', 'QUALIFIED', 'CONVERTED', 'COLD'];

    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const lead = await prisma.lead.update({
      where: { id: req.params.id },
      data: {
        ...(status && { status }),
        ...(name && { name }),
        ...(email && { email }),
      },
      include: { enrichmentResult: true },
    });

    res.json(lead);
  } catch (err) {
    console.error('Update lead error:', err);
    res.status(500).json({ error: 'Failed to update lead' });
  }
});

/**
 * POST /api/leads/:id/call
 * Log a call attempt
 */
router.post('/:id/call', async (req, res) => {
  try {
    const lead = await prisma.lead.findFirst({
      where: { id: req.params.id, organizationId: req.orgId }
    });

    if (!lead) return res.status(404).json({ error: 'Lead not found' });

    const callLog = await logCallAttempt(req.params.id, req.user.id, req.orgId);
    res.json({ success: true, callLog });
  } catch (err) {
    console.error('Log call error:', err);
    res.status(500).json({ error: 'Failed to log call' });
  }
});

/**
 * POST /api/leads/:id/whatsapp
 * Log a WhatsApp message sent
 */
router.post('/:id/whatsapp', async (req, res) => {
  try {
    const lead = await prisma.lead.findFirst({
      where: { id: req.params.id, organizationId: req.orgId }
    });

    if (!lead) return res.status(404).json({ error: 'Lead not found' });

    const whatsappLog = await logWhatsAppSent(req.params.id, req.user.id, req.orgId);
    res.json({ success: true, whatsappLog });
  } catch (err) {
    console.error('Log whatsapp error:', err);
    res.status(500).json({ error: 'Failed to log whatsapp' });
  }
});

/**
 * DELETE /api/leads/:id
 * Managers and admins only
 */
router.delete('/:id', requireRole('ADMIN', 'MANAGER'), async (req, res) => {
  try {
    await prisma.lead.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (err) {
    console.error('Delete lead error:', err);
    res.status(500).json({ error: 'Failed to delete lead' });
  }
});

module.exports = router;
