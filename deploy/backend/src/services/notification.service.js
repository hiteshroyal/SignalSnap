/**
 * Notification Service — SignalSnap v2
 * Real Nodemailer (Gmail SMTP) + real Slack webhook integration.
 * Reads per-org settings to decide channels + threshold.
 */

const nodemailer = require('nodemailer');
const { PrismaClient } = require('@prisma/client');
const logger = require('../utils/logger');

const prisma = new PrismaClient();

// ── Email Transporter ─────────────────────────────────────────────
let _transporter = null;

const getTransporter = () => {
  if (_transporter) return _transporter;

  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    logger.warn('Email: SMTP_USER/SMTP_PASS not set — email notifications disabled');
    return null;
  }

  _transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    secure: false, // TLS
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  return _transporter;
};

// ── Get Org Settings ──────────────────────────────────────────────
const getOrgSettings = async (organizationId) => {
  if (!organizationId) return null;
  return prisma.orgSettings.findUnique({ where: { organizationId } });
};

// ── Slack ─────────────────────────────────────────────────────────
const sendSlackNotification = async (payload, orgSettings) => {
  const webhookUrl =
    orgSettings?.slackWebhookUrl || process.env.SLACK_WEBHOOK_URL;

  const { lead, assignedTo, score } = payload;
  const company = lead?.enrichmentResult?.company || 'Unknown Company';
  const name = lead?.name || lead?.email || 'Anonymous';
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

  const message = {
    text: `🔥 *Hot Lead Alert — ${name}*`,
    blocks: [
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text:
            `*🔥 Hot Lead Assigned to ${assignedTo?.name || 'Sales Team'}*\n\n` +
            `👤 *Visitor:* ${name}\n` +
            `🏢 *Company:* ${company}\n` +
            `📊 *Score:* ${score}/100\n` +
            `🔗 *View Lead:* <${frontendUrl}/leads/${lead?.id}|Open in SignalSnap>`,
        },
      },
      {
        type: 'context',
        elements: [
          {
            type: 'mrkdwn',
            text: `SignalSnap • ${new Date().toLocaleString()}`,
          },
        ],
      },
    ],
  };

  if (!webhookUrl || webhookUrl.includes('MOCK')) {
    logger.debug('[Slack] No webhook configured — skipping', { name, score });
    return { success: true, skipped: true };
  }

  try {
    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(message),
    });

    if (!res.ok) throw new Error(`Slack returned ${res.status}`);
    logger.info('Slack notification sent', { name, score });
    return { success: true };
  } catch (err) {
    logger.error('Slack notification failed', { error: err.message });
    return { success: false, error: err.message };
  }
};

// ── Email ──────────────────────────────────────────────────────────
const sendEmailNotification = async (payload, orgSettings) => {
  const transporter = getTransporter();
  if (!transporter) return { success: true, skipped: true };

  const { lead, assignedTo, score } = payload;
  const name = lead?.name || lead?.email || 'Anonymous visitor';
  const company = lead?.enrichmentResult?.company || 'Unknown Company';
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

  // Determine recipients: SDR assigned + optional org-wide list
  const recipients = [
    assignedTo?.email,
    ...(orgSettings?.emailRecipients?.split(',').map((e) => e.trim()) || []),
  ]
    .filter(Boolean)
    .join(', ');

  if (!recipients) {
    logger.warn('Email: No recipients found, skipping');
    return { success: true, skipped: true };
  }

  const aiExplanation = lead?.aiScoreExplanation?.explanation || '';

  const html = `
  <!DOCTYPE html>
  <html>
  <head>
    <style>
      body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #0f0f1a; color: #e2e8f0; margin: 0; padding: 0; }
      .container { max-width: 600px; margin: 32px auto; background: #1a1a2e; border-radius: 12px; overflow: hidden; }
      .header { background: linear-gradient(135deg, #6366f1, #8b5cf6); padding: 32px 24px; text-align: center; }
      .header h1 { margin: 0; font-size: 24px; color: white; }
      .header p { margin: 8px 0 0; color: rgba(255,255,255,0.8); }
      .body { padding: 24px; }
      .score-badge { display: inline-block; background: #ef4444; color: white; font-size: 28px; font-weight: 700; padding: 8px 20px; border-radius: 8px; margin: 16px 0; }
      .info-table { width: 100%; border-collapse: collapse; margin: 16px 0; }
      .info-table td { padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,0.05); color: #94a3b8; }
      .info-table td:first-child { color: #6366f1; font-weight: 600; width: 130px; }
      .explanation { background: rgba(99,102,241,0.1); border: 1px solid rgba(99,102,241,0.3); border-radius: 8px; padding: 16px; margin: 16px 0; font-size: 14px; color: #a5b4fc; }
      .cta { text-align: center; margin: 24px 0; }
      .cta a { background: #6366f1; color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; display: inline-block; }
      .footer { text-align: center; padding: 16px; font-size: 12px; color: #475569; }
    </style>
  </head>
  <body>
    <div class="container">
      <div class="header">
        <h1>🔥 Hot Lead Alert</h1>
        <p>A high-intent lead has been assigned to you</p>
      </div>
      <div class="body">
        <div class="score-badge">Score: ${score}/100</div>
        <table class="info-table">
          <tr><td>Visitor</td><td>${name}</td></tr>
          <tr><td>Company</td><td>${company}</td></tr>
          <tr><td>Assigned To</td><td>${assignedTo?.name || 'You'}</td></tr>
        </table>
        ${aiExplanation ? `<div class="explanation">🤖 <strong>AI Insight:</strong> ${aiExplanation}</div>` : ''}
        <div class="cta">
          <a href="${frontendUrl}/leads/${lead?.id}">View Lead in SignalSnap →</a>
        </div>
      </div>
      <div class="footer">SignalSnap — Real-Time Lead Intelligence</div>
    </div>
  </body>
  </html>`;

  try {
    await transporter.sendMail({
      from: `"SignalSnap" <${process.env.EMAIL_FROM || process.env.SMTP_USER}>`,
      to: recipients,
      subject: `🔥 Hot Lead: ${name} from ${company} (Score: ${score})`,
      html,
    });
    logger.info('Email notification sent', { to: recipients, score });
    return { success: true };
  } catch (err) {
    logger.error('Email notification failed', { error: err.message });
    return { success: false, error: err.message };
  }
};

// ── Main Dispatcher ───────────────────────────────────────────────
const sendNotification = async ({ type, leadId, userId, organizationId, payload }) => {
  try {
    const orgSettings = await getOrgSettings(organizationId);

    let result;
    if (type === 'SLACK') {
      if (orgSettings?.slackEnabled === false) {
        result = { success: true, skipped: true };
      } else {
        result = await sendSlackNotification(payload, orgSettings);
      }
    } else if (type === 'EMAIL') {
      if (orgSettings?.emailEnabled === false) {
        result = { success: true, skipped: true };
      } else {
        result = await sendEmailNotification(payload, orgSettings);
      }
    } else {
      result = { success: true, channel: 'webhook' };
    }

    await prisma.notification.create({
      data: {
        type,
        payload: payload || {},
        status: result.success ? 'SENT' : 'FAILED',
        leadId: leadId || null,
        userId: userId || null,
        organizationId: organizationId || null,
        sentAt: new Date(),
      },
    });

    return result;
  } catch (err) {
    logger.error('Notification dispatch error', { error: err.message, type });
    try {
      await prisma.notification.create({
        data: {
          type,
          payload: payload || {},
          status: 'FAILED',
          leadId: leadId || null,
          userId: userId || null,
          organizationId: organizationId || null,
        },
      });
    } catch (_) {}
    return { success: false, error: err.message };
  }
};

module.exports = { sendNotification, sendSlackNotification, sendEmailNotification };
