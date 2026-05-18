require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const http = require('http');
const path = require('path');
const rateLimit = require('express-rate-limit');
const { v4: uuidv4 } = require('uuid');

const logger = require('./utils/logger');
const { initWebSocketServer } = require('./websocket/ws.server');
const { startQueueWorker } = require('./services/queue.service');
const { startScoreDecayJob } = require('./jobs/scoreDecay.job');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Routes
const authRoutes = require('./routes/auth.routes');
const pixelRoutes = require('./routes/pixel.routes');
const leadsRoutes = require('./routes/leads.routes');
const analyticsRoutes = require('./routes/analytics.routes');
const adminRoutes = require('./routes/admin.routes');
const trackRoutes = require('./routes/track.routes');
const billingRoutes = require('./routes/billing.routes');
const settingsRoutes = require('./routes/settings.routes');

const app = express();
const server = http.createServer(app);

// ── Request ID ──────────────────────────────────────────────────────
app.use((req, res, next) => {
  req.id = uuidv4();
  res.setHeader('X-Request-Id', req.id);
  next();
});

// ── Security ────────────────────────────────────────────────────────
app.use(helmet({
  crossOriginEmbedderPolicy: false,
  contentSecurityPolicy: false,
}));

app.use(cors({
  origin: function (origin, callback) {
    if (!origin) return callback(null, true);
    return callback(null, true); // tighten in production
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
}));

app.options('/api/pixel', cors({ origin: '*' }));

// ── Request Logging ─────────────────────────────────────────────────
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    if (req.path !== '/health') {
      logger.debug(`${req.method} ${req.path} ${res.statusCode} ${duration}ms`, {
        requestId: req.id,
      });
    }
  });
  next();
});

app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// ── Serve snap.js ──────────────────────────────────────────────────
app.get('/snap.js', cors({ origin: '*' }), (req, res) => {
  res.set('Content-Type', 'application/javascript');
  res.set('Cache-Control', 'public, max-age=3600');
  res.set('Access-Control-Allow-Origin', '*');
  res.sendFile(path.join(__dirname, '..', '..', 'snap.js'));
});

// ── Rate Limiting ───────────────────────────────────────────────────
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  message: { error: 'Too many requests, please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const pixelLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 200,
  message: { error: 'Rate limit exceeded.' },
});

app.use('/api', apiLimiter);
app.use('/api/pixel', cors({ origin: '*' }), pixelLimiter);

// ── Routes ──────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/pixel', pixelRoutes);
app.use('/api/leads', leadsRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/billing', billingRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/track', trackRoutes);

// ── Health Check ────────────────────────────────────────────────────
app.get('/health', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      status: 'ok',
      service: 'signalsnap-backend',
      version: '2.4.0',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    res.status(503).json({
      status: 'error',
      service: 'signalsnap-backend',
      database: 'disconnected',
      timestamp: new Date().toISOString(),
    });
  }
});

// ── 404 Handler ─────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ── Global Error Handler ────────────────────────────────────────────
app.use((err, req, res, next) => {
  logger.error('Unhandled error', {
    error: err.message,
    stack: err.stack,
    path: req.path,
    requestId: req.id,
  });
  const status = err.status || err.statusCode || 500;
  res.status(status).json({
    error: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
    requestId: req.id,
  });
});

// ── WebSocket ────────────────────────────────────────────────────────
initWebSocketServer(server);

// ── Background Jobs ─────────────────────────────────────────────────
startQueueWorker();
startScoreDecayJob();

// ── Listen ───────────────────────────────────────────────────────────
const PORT = parseInt(process.env.PORT || '5000', 10);

server.listen(PORT, '0.0.0.0', () => {
  logger.info(`🚀 SignalSnap v2 Backend running`, {
    port: PORT,
    env: process.env.NODE_ENV || 'development',
    ws: `ws://0.0.0.0:${PORT}/ws`,
  });
});

module.exports = { app, server };
