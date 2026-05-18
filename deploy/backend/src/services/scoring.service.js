/**
 * AI-Hybrid Scoring Service — SignalSnap v2
 *
 * Final score = (1 - aiWeight) × ruleScore + aiWeight × aiScore
 * Default aiWeight = 0.4 (configurable per org via OrgSettings)
 *
 * AI features:
 *   - page_views (volume signal)
 *   - clicks (engagement signal)
 *   - form_submits (conversion signal)
 *   - return_visits (loyalty signal)
 *   - time_on_site_min (depth signal)
 *   - visit_frequency (persistence signal)
 */

const { PrismaClient } = require('@prisma/client');
const logger = require('../utils/logger');

const prisma = new PrismaClient();

// ── Rules Cache (per-org, 60s TTL) ──────────────────────────────
const rulesCache = new Map(); // orgId → { rules, expiry }

const getScoringRules = async (orgId) => {
  const cached = rulesCache.get(orgId);
  if (cached && Date.now() < cached.expiry) return cached.rules;

  const rules = await prisma.scoringRule.findMany({
    where: {
      isActive: true,
      organizationId: orgId || undefined,
    },
    orderBy: { weight: 'desc' },
  });

  rulesCache.set(orgId, { rules, expiry: Date.now() + 60000 });
  return rules;
};

const invalidateRulesCache = (orgId) => {
  if (orgId) rulesCache.delete(orgId);
  else rulesCache.clear();
};

// ── AI Logistic-Regression Heuristic ─────────────────────────────
/**
 * Computes a 0-100 AI intent score using a weighted logistic function.
 * Weights are hand-tuned from SaaS lead conversion research.
 */
const computeAiScore = (features) => {
  const {
    pageViews = 0,
    clicks = 0,
    formSubmits = 0,
    returnVisits = 0,
    timeOnSiteMin = 0,
    visitFreq = 0,
  } = features;

  // Weighted linear combination (logit input)
  const logit =
    0.08 * Math.min(pageViews, 20) +     // caps at 20 pages
    0.15 * Math.min(clicks, 10) +          // caps at 10 clicks
    0.35 * Math.min(formSubmits, 3) +      // form submit = strong signal
    0.25 * Math.min(returnVisits, 5) +     // return visits = loyalty
    0.10 * Math.min(timeOnSiteMin, 30) +   // caps at 30 mins
    0.07 * Math.min(visitFreq, 5) -        // visit frequency bonus
    1.2;                                    // intercept (baseline offset)

  // Sigmoid to 0-1, then scale to 0-100
  const probability = 1 / (1 + Math.exp(-logit));
  return Math.round(probability * 100);
};

/**
 * Build a human-readable explanation from features + score
 */
const buildExplanation = (features, aiScore, ruleScore, finalScore) => {
  const factors = [];

  if (features.formSubmits >= 1)
    factors.push({ label: 'Form submitted', impact: 'Very High', icon: 'form' });
  if (features.returnVisits >= 2)
    factors.push({ label: `Returned ${features.returnVisits}× times`, impact: 'High', icon: 'return' });
  if (features.pageViews >= 5)
    factors.push({ label: `Viewed ${features.pageViews} pages`, impact: 'Medium', icon: 'page' });
  if (features.clicks >= 3)
    factors.push({ label: `${features.clicks} CTA clicks`, impact: 'Medium', icon: 'click' });
  if (features.timeOnSiteMin >= 5)
    factors.push({ label: `${features.timeOnSiteMin.toFixed(1)} min on site`, impact: 'Medium', icon: 'time' });

  const topFactor = factors[0]?.label || 'General browsing activity';
  let headline = '';

  if (finalScore >= 80) headline = `🔥 Hot lead — ${topFactor}`;
  else if (finalScore >= 60) headline = `⚡ Strong intent — ${topFactor}`;
  else if (finalScore >= 40) headline = `🟡 Warming up — ${topFactor}`;
  else headline = `❄️ Early stage — Limited signals so far`;

  return { headline, factors };
};

// ── Main Score Calculation ────────────────────────────────────────
const calculateScore = async (leadId, orgId) => {
  try {
    const [rules, events, orgSettings] = await Promise.all([
      getScoringRules(orgId),
      prisma.signalEvent.findMany({
        where: { leadId },
        select: { type: true, timestamp: true },
        orderBy: { timestamp: 'asc' },
      }),
      orgId
        ? prisma.orgSettings.findUnique({ where: { organizationId: orgId } })
        : null,
    ]);

    if (events.length === 0) return 0;

    // ── Rule-Based Score ─────────────────────────────────────────
    const eventCounts = {};
    for (const e of events) {
      eventCounts[e.type] = (eventCounts[e.type] || 0) + 1;
    }

    let ruleScore = 0;
    for (const rule of rules) {
      const count = eventCounts[rule.eventType] || 0;
      if (count === 0) continue;
      const first = rule.weight;
      const additional = Math.floor(rule.weight * 0.5) * Math.max(0, count - 1);
      ruleScore += Math.min(first + additional, rule.maxScore);
    }

    // Recency boost
    const hasRecent = events.some(
      (e) => Date.now() - new Date(e.timestamp).getTime() < 3600000
    );
    if (hasRecent) ruleScore += 5;
    ruleScore = Math.min(ruleScore, 100);

    // ── AI Score ─────────────────────────────────────────────────
    const aiEnabled = orgSettings?.aiScoringEnabled ?? true;
    const aiWeight = orgSettings?.aiScoringWeight ?? 0.4;

    // Derive time on site from event span
    const firstTs = new Date(events[0].timestamp).getTime();
    const lastTs = new Date(events[events.length - 1].timestamp).getTime();
    const timeOnSiteMin = (lastTs - firstTs) / 60000;

    // Count unique sessions as visit frequency proxy
    const uniqueDays = new Set(
      events.map((e) => new Date(e.timestamp).toDateString())
    ).size;

    const features = {
      pageViews: eventCounts['PAGE_VIEW'] || 0,
      clicks: (eventCounts['BUTTON_CLICK'] || 0) + (eventCounts['EMAIL_CLICK'] || 0),
      formSubmits: eventCounts['FORM_SUBMIT'] || 0,
      returnVisits: eventCounts['RETURN_VISIT'] || 0,
      timeOnSiteMin,
      visitFreq: uniqueDays,
    };

    const aiScore = aiEnabled ? computeAiScore(features) : ruleScore;

    // ── Hybrid Final Score ────────────────────────────────────────
    const w = aiEnabled ? aiWeight : 0;
    const finalScore = Math.min(
      Math.round((1 - w) * ruleScore + w * aiScore),
      100
    );

    // ── Save AI Explanation ───────────────────────────────────────
    const { headline, factors } = buildExplanation(features, aiScore, ruleScore, finalScore);

    await prisma.aiScoreExplanation.upsert({
      where: { leadId },
      create: {
        leadId,
        ruleScore,
        aiScore,
        finalScore,
        explanation: headline,
        factors,
        ...features,
        visitFreq: uniqueDays,
      },
      update: {
        ruleScore,
        aiScore,
        finalScore,
        explanation: headline,
        factors,
        ...features,
        visitFreq: uniqueDays,
      },
    });

    return finalScore;
  } catch (err) {
    logger.error('Scoring error (non-fatal)', { error: err.message, leadId });
    return 0;
  }
};

const getStatusFromScore = (score) => {
  if (score >= 80) return 'HOT';
  if (score >= 50) return 'ACTIVE';
  return 'NEW';
};

const updateLeadScore = async (leadId, orgId) => {
  const score = await calculateScore(leadId, orgId);
  const status = getStatusFromScore(score);

  const updatedLead = await prisma.lead.update({
    where: { id: leadId },
    data: { score, status },
    include: { enrichmentResult: true },
  });

  return { lead: updatedLead, score };
};

const getScoreBreakdown = async (leadId, orgId) => {
  const [rules, events, aiExplanation] = await Promise.all([
    getScoringRules(orgId),
    prisma.signalEvent.findMany({
      where: { leadId },
      select: { type: true, timestamp: true },
    }),
    prisma.aiScoreExplanation.findUnique({ where: { leadId } }),
  ]);

  const eventCounts = {};
  for (const e of events) {
    eventCounts[e.type] = (eventCounts[e.type] || 0) + 1;
  }

  const breakdown = rules.map((rule) => {
    const count = eventCounts[rule.eventType] || 0;
    const first = count > 0 ? rule.weight : 0;
    const additional = count > 1 ? Math.floor(rule.weight * 0.5) * (count - 1) : 0;
    const earned = Math.min(first + additional, rule.maxScore);
    return {
      rule: rule.name,
      eventType: rule.eventType,
      weight: rule.weight,
      occurrences: count,
      earned,
      maxPossible: rule.maxScore,
    };
  });

  return {
    breakdown: breakdown.filter((b) => b.occurrences > 0),
    aiExplanation,
  };
};

module.exports = {
  calculateScore,
  updateLeadScore,
  getStatusFromScore,
  getScoreBreakdown,
  invalidateRulesCache,
};
