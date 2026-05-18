/**
 * Auth Routes — SignalSnap v2
 * JWT access + refresh token rotation
 */

const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');
const { z } = require('zod');
const { v4: uuidv4 } = require('uuid');
const { authenticate } = require('../middleware/auth.middleware');
const logger = require('../utils/logger');

const router = express.Router();
const prisma = new PrismaClient();

const ACCESS_EXPIRY = '15m';
const REFRESH_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(1),
  orgName: z.string().min(1).optional(),
  role: z.enum(['ADMIN', 'MANAGER', 'SDR']).optional().default('ADMIN'),
});

const generateTokens = (user) => {
  const payload = {
    id: user.id,
    email: user.email,
    role: user.role,
    organizationId: user.organizationId || null,
  };

  const accessToken = jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: ACCESS_EXPIRY,
  });

  const refreshToken = uuidv4();
  return { accessToken, refreshToken };
};

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const result = loginSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({ error: 'Invalid input', details: result.error.issues });
    }

    const { email, password } = result.data;
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const { accessToken, refreshToken } = generateTokens(user);

    // Store refresh token
    await prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt: new Date(Date.now() + REFRESH_EXPIRY_MS),
      },
    });

    logger.info('User logged in', { userId: user.id, email: user.email });

    res.json({
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        organizationId: user.organizationId,
      },
    });
  } catch (err) {
    logger.error('Login error', { error: err.message });
    res.status(500).json({ error: 'Login failed' });
  }
});

// POST /api/auth/register — creates user + org
router.post('/register', async (req, res) => {
  try {
    const result = registerSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({ error: 'Invalid input', details: result.error.issues });
    }

    const { email, password, name, orgName, role } = result.data;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    // Create org + user + settings in transaction
    const { user, org } = await prisma.$transaction(async (tx) => {
      const slug =
        (orgName || name)
          .toLowerCase()
          .replace(/[^a-z0-9]/g, '-')
          .replace(/-+/g, '-') +
        '-' +
        Date.now().toString(36);

      const org = await tx.organization.create({
        data: {
          name: orgName || `${name}'s Org`,
          slug,
          plan: 'FREE',
          leadLimit: 100,
        },
      });

      await tx.orgSettings.create({
        data: { organizationId: org.id },
      });

      const user = await tx.user.create({
        data: {
          email,
          password: hashedPassword,
          name,
          role,
          organizationId: org.id,
        },
      });

      return { user, org };
    });

    const { accessToken, refreshToken } = generateTokens(user);

    await prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt: new Date(Date.now() + REFRESH_EXPIRY_MS),
      },
    });

    logger.info('New user registered', { userId: user.id, orgId: org.id });

    res.status(201).json({
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        organizationId: user.organizationId,
      },
    });
  } catch (err) {
    logger.error('Register error', { error: err.message });
    res.status(500).json({ error: 'Registration failed' });
  }
});

// POST /api/auth/refresh — exchange refresh token for new access token
router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token required' });
    }

    const stored = await prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: { user: true },
    });

    if (!stored || stored.isRevoked || new Date() > stored.expiresAt) {
      return res.status(401).json({ error: 'Invalid or expired refresh token' });
    }

    if (!stored.user.isActive) {
      return res.status(401).json({ error: 'Account deactivated' });
    }

    // Rotate: revoke old, issue new
    const { accessToken, refreshToken: newRefreshToken } = generateTokens(stored.user);

    await prisma.$transaction([
      prisma.refreshToken.update({
        where: { id: stored.id },
        data: { isRevoked: true },
      }),
      prisma.refreshToken.create({
        data: {
          token: newRefreshToken,
          userId: stored.user.id,
          expiresAt: new Date(Date.now() + REFRESH_EXPIRY_MS),
        },
      }),
    ]);

    res.json({ accessToken, refreshToken: newRefreshToken });
  } catch (err) {
    logger.error('Token refresh error', { error: err.message });
    res.status(500).json({ error: 'Token refresh failed' });
  }
});

// POST /api/auth/logout
router.post('/logout', async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) {
      await prisma.refreshToken.updateMany({
        where: { token: refreshToken },
        data: { isRevoked: true },
      });
    }
    res.json({ success: true });
  } catch (err) {
    res.json({ success: true }); // Always succeed logout
  }
});

// GET /api/auth/me
router.get('/me', authenticate, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true, email: true, name: true, role: true,
        organizationId: true,
        organization: {
          select: {
            id: true, name: true, plan: true,
            leadCount: true, leadLimit: true,
          },
        },
      },
    });
    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

module.exports = router;
