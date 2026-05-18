const express = require('express');
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const { z } = require('zod');
const { authenticate, requireRole } = require('../middleware/auth.middleware');

const router = express.Router();
const prisma = new PrismaClient();

// All admin routes: authenticated + Manager or Admin
router.use(authenticate);
router.use(requireRole('ADMIN', 'MANAGER'));

// ─── Scoring Rules ──────────────────────────────────────────

/**
 * GET /api/admin/scoring-rules
 */
router.get('/scoring-rules', async (req, res) => {
  try {
    const rules = await prisma.scoringRule.findMany({
      orderBy: { eventType: 'asc' },
    });
    res.json(rules);
  } catch (err) {
    console.error('Get scoring rules error:', err);
    res.status(500).json({ error: 'Failed to fetch scoring rules' });
  }
});

/**
 * POST /api/admin/scoring-rules
 * Create a new rule
 */
const ruleSchema = z.object({
  name: z.string().min(1),
  eventType: z.enum(['PAGE_VIEW', 'BUTTON_CLICK', 'FORM_SUBMIT', 'EMAIL_CLICK', 'RETURN_VISIT', 'PRICING_VIEW', 'DEMO_REQUEST']),
  weight: z.number().int().min(0).max(100),
  maxScore: z.number().int().min(1).max(100).optional().default(100),
  description: z.string().optional(),
  conditions: z.record(z.any()).optional(),
  isActive: z.boolean().optional().default(true),
});

router.post('/scoring-rules', requireRole('ADMIN'), async (req, res) => {
  try {
    const result = ruleSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({ error: 'Invalid rule data', details: result.error.issues });
    }

    const rule = await prisma.scoringRule.create({ data: result.data });
    res.status(201).json(rule);
  } catch (err) {
    console.error('Create rule error:', err);
    res.status(500).json({ error: 'Failed to create rule' });
  }
});

/**
 * PUT /api/admin/scoring-rules/:id
 */
router.put('/scoring-rules/:id', requireRole('ADMIN'), async (req, res) => {
  try {
    const result = ruleSchema.partial().safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({ error: 'Invalid rule data' });
    }

    const rule = await prisma.scoringRule.update({
      where: { id: req.params.id },
      data: result.data,
    });
    res.json(rule);
  } catch (err) {
    console.error('Update rule error:', err);
    res.status(500).json({ error: 'Failed to update rule' });
  }
});

/**
 * DELETE /api/admin/scoring-rules/:id
 */
router.delete('/scoring-rules/:id', requireRole('ADMIN'), async (req, res) => {
  try {
    await prisma.scoringRule.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete rule' });
  }
});

// ─── Users ──────────────────────────────────────────────────

/**
 * GET /api/admin/users
 */
router.get('/users', async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        createdAt: true,
        _count: { select: { assignments: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

/**
 * POST /api/admin/users
 * ADMIN only
 */
router.post('/users', requireRole('ADMIN'), async (req, res) => {
  try {
    const { email, password, name, role } = req.body;
    if (!email || !password || !name) {
      return res.status(400).json({ error: 'email, password and name are required' });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: { email, password: hashedPassword, name, role: role || 'SDR' },
      select: { id: true, email: true, name: true, role: true, createdAt: true },
    });

    res.status(201).json(user);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create user' });
  }
});

/**
 * PATCH /api/admin/users/:id
 */
router.patch('/users/:id', requireRole('ADMIN'), async (req, res) => {
  try {
    const { name, role, isActive } = req.body;
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: {
        ...(name && { name }),
        ...(role && { role }),
        ...(isActive !== undefined && { isActive }),
      },
      select: { id: true, email: true, name: true, role: true, isActive: true },
    });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update user' });
  }
});

// ─── Tracking Pixels ──────────────────────────────────────

/**
 * GET /api/admin/pixels
 */
router.get('/pixels', async (req, res) => {
  try {
    const pixels = await prisma.trackingPixel.findMany({
      orderBy: { createdAt: 'desc' },
    });
    res.json(pixels);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch pixels' });
  }
});

/**
 * POST /api/admin/pixels
 */
router.post('/pixels', async (req, res) => {
  try {
    const { name, domain } = req.body;
    if (!name || !domain) {
      return res.status(400).json({ error: 'name and domain are required' });
    }

    const { v4: uuidv4 } = require('uuid');
    const apiKey = `snap_${uuidv4().replace(/-/g, '').substring(0, 24)}`;

    const pixel = await prisma.trackingPixel.create({
      data: { name, domain, apiKey, ownerId: req.user.id },
    });

    res.status(201).json(pixel);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create pixel' });
  }
});

module.exports = router;
