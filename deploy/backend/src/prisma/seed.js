/**
 * Seed Script — SignalSnap v2
 * Creates demo org, users, settings, scoring rules, and sample leads
 */
require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding SignalSnap v2 database...\n');

  // ── Organization ──────────────────────────────────────────────────
  const org = await prisma.organization.upsert({
    where: { slug: 'signalsnap-demo' },
    update: {},
    create: {
      name: 'SignalSnap Demo',
      slug: 'signalsnap-demo',
      plan: 'PRO',
      leadLimit: -1, // Unlimited for demo
    },
  });

  // ── Org Settings ──────────────────────────────────────────────────
  await prisma.orgSettings.upsert({
    where: { organizationId: org.id },
    update: {},
    create: {
      organizationId: org.id,
      slackEnabled: false,
      emailEnabled: true,
      hotLeadThreshold: 75,
      aiScoringEnabled: true,
      aiScoringWeight: 0.4,
    },
  });

  console.log('✅ Organization + settings seeded');

  // ── Users ─────────────────────────────────────────────────────────
  const [adminPw, managerPw, sdrPw] = await Promise.all([
    bcrypt.hash('admin123', 10),
    bcrypt.hash('manager123', 10),
    bcrypt.hash('sdr123', 10),
  ]);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@signalsnap.io' },
    update: { organizationId: org.id },
    create: {
      email: 'admin@signalsnap.io',
      password: adminPw,
      name: 'Alex Admin',
      role: 'ADMIN',
      organizationId: org.id,
    },
  });

  const manager = await prisma.user.upsert({
    where: { email: 'manager@signalsnap.io' },
    update: { organizationId: org.id },
    create: {
      email: 'manager@signalsnap.io',
      password: managerPw,
      name: 'Morgan Manager',
      role: 'MANAGER',
      organizationId: org.id,
    },
  });

  const sdr1 = await prisma.user.upsert({
    where: { email: 'sdr1@signalsnap.io' },
    update: { organizationId: org.id },
    create: {
      email: 'sdr1@signalsnap.io',
      password: sdrPw,
      name: 'Sam SDR',
      role: 'SDR',
      organizationId: org.id,
    },
  });

  const sdr2 = await prisma.user.upsert({
    where: { email: 'sdr2@signalsnap.io' },
    update: { organizationId: org.id },
    create: {
      email: 'sdr2@signalsnap.io',
      password: sdrPw,
      name: 'Jordan SDR',
      role: 'SDR',
      organizationId: org.id,
    },
  });

  console.log('✅ Users seeded');

  // ── Scoring Rules (org-scoped) ─────────────────────────────────────
  const existingRules = await prisma.scoringRule.count({ where: { organizationId: org.id } });

  if (existingRules === 0) {
    const rulesData = [
      { name: 'Page View', eventType: 'PAGE_VIEW', weight: 5, maxScore: 100, description: 'Visitor viewed a page' },
      { name: 'Pricing Page View', eventType: 'PRICING_VIEW', weight: 25, maxScore: 100, description: 'Viewed pricing — high intent' },
      { name: 'Button Click', eventType: 'BUTTON_CLICK', weight: 10, maxScore: 100, description: 'Clicked a CTA button' },
      { name: 'Form Submission', eventType: 'FORM_SUBMIT', weight: 30, maxScore: 100, description: 'Submitted a form — very high intent' },
      { name: 'Email Link Click', eventType: 'EMAIL_CLICK', weight: 15, maxScore: 100, description: 'Clicked an email link' },
      { name: 'Return Visit', eventType: 'RETURN_VISIT', weight: 20, maxScore: 100, description: 'Returned to the site' },
      { name: 'Demo Request', eventType: 'DEMO_REQUEST', weight: 40, maxScore: 100, description: 'Explicitly requested a demo' },
    ];

    await prisma.scoringRule.createMany({
      data: rulesData.map((r) => ({ ...r, organizationId: org.id })),
    });
    console.log('✅ Scoring rules seeded');
  }

  // ── Tracking Pixel ─────────────────────────────────────────────────
  await prisma.trackingPixel.upsert({
    where: { apiKey: 'snap_demo_pixel_key_001' },
    update: { organizationId: org.id },
    create: {
      name: 'Demo Website Pixel',
      domain: 'localhost',
      apiKey: 'snap_demo_pixel_key_001',
      organizationId: org.id,
      ownerId: admin.id,
    },
  });
  console.log('✅ Tracking pixel seeded');

  // ── Sample Leads ──────────────────────────────────────────────────
  const existingLeads = await prisma.lead.count({ where: { organizationId: org.id } });

  if (existingLeads === 0) {
    const companies = [
      { company: 'Acme Corp', domain: 'acme.com', industry: 'SaaS', location: 'San Francisco, CA', country: 'US' },
      { company: 'TechFlow Inc', domain: 'techflow.io', industry: 'FinTech', location: 'New York, NY', country: 'US' },
      { company: 'Nexus Digital', domain: 'nexus.digital', industry: 'E-commerce', location: 'Austin, TX', country: 'US' },
      { company: 'Vertex Labs', domain: 'vertexlabs.ai', industry: 'AI/ML', location: 'Seattle, WA', country: 'US' },
      { company: 'Orbit Solutions', domain: 'orbitsol.com', industry: 'Healthcare', location: 'Boston, MA', country: 'US' },
      { company: 'Quantum Dynamics', domain: 'qdyn.io', industry: 'DeepTech', location: 'Austin, TX', country: 'US' },
    ];

    const seedLeads = [
      { email: 'sarah.chen@acme.com', name: 'Sarah Chen', score: 87, status: 'HOT', ip: '192.168.1.10', companyIdx: 0 },
      { email: 'mike.ross@techflow.io', name: 'Mike Ross', score: 72, status: 'ACTIVE', ip: '10.0.0.5', companyIdx: 1 },
      { email: 'alex.k@nexus.digital', name: 'Alex Kumar', score: 45, status: 'ACTIVE', ip: '172.16.0.3', companyIdx: 2 },
      { email: 'jen.w@vertexlabs.ai', name: 'Jennifer Wang', score: 93, status: 'HOT', ip: '192.168.2.1', companyIdx: 3 },
      { email: null, name: null, score: 15, status: 'NEW', ip: '10.0.1.22', companyIdx: 4 },
      { email: 'david.p@qdyn.io', name: 'David Park', score: 61, status: 'ACTIVE', ip: '10.0.2.55', companyIdx: 5 },
    ];

    for (let i = 0; i < seedLeads.length; i++) {
      const l = seedLeads[i];
      const comp = companies[l.companyIdx];
      const sessionId = uuidv4();

      const createdLead = await prisma.lead.create({
        data: {
          email: l.email,
          name: l.name,
          ip: l.ip,
          sessionId,
          score: l.score,
          status: l.status,
          source: 'pixel',
          organizationId: org.id,
          createdAt: new Date(Date.now() - (i + 1) * 3600000 * 2),
          enrichmentResult: {
            create: {
              company: comp.company,
              domain: comp.domain,
              industry: comp.industry,
              location: comp.location,
              country: comp.country,
              confidence: 0.7 + Math.random() * 0.3,
            },
          },
        },
      });

      // Seed AI explanation for high-score leads
      if (l.score >= 60) {
        await prisma.aiScoreExplanation.create({
          data: {
            leadId: createdLead.id,
            ruleScore: Math.round(l.score * 0.6),
            aiScore: Math.round(l.score * 1.2),
            finalScore: l.score,
            pageViews: Math.floor(l.score / 12),
            clicks: Math.floor(l.score / 25),
            formSubmits: l.score >= 80 ? 1 : 0,
            returnVisits: l.score >= 70 ? 2 : 0,
            timeOnSiteMin: l.score / 8,
            visitFreq: l.score >= 70 ? 2 : 1,
            explanation:
              l.score >= 80
                ? `🔥 Hot lead — Form submitted`
                : `⚡ Strong intent — Viewed ${Math.floor(l.score / 12)} pages`,
            factors: [
              { label: `Viewed ${Math.floor(l.score / 12)} pages`, impact: 'Medium', icon: 'page' },
              ...(l.score >= 80 ? [{ label: 'Form submitted', impact: 'Very High', icon: 'form' }] : []),
              ...(l.score >= 70 ? [{ label: 'Returned 2× times', impact: 'High', icon: 'return' }] : []),
            ],
          },
        });
      }

      // Seed events (multiple sessions)
      const eventTypes = ['PAGE_VIEW', 'PRICING_VIEW', 'BUTTON_CLICK', 'FORM_SUBMIT', 'RETURN_VISIT'];
      const numEvents = Math.floor(l.score / 12) + 2;
      const session2 = uuidv4();

      for (let e = 0; e < numEvents; e++) {
        const useSession2 = e > numEvents / 2;
        await prisma.signalEvent.create({
          data: {
            leadId: createdLead.id,
            type: eventTypes[e % eventTypes.length],
            url: e % 2 === 0 ? 'https://demo.com/pricing' : 'https://demo.com/',
            sessionId: useSession2 ? session2 : sessionId,
            ip: l.ip,
            metadata: { page: e % 2 === 0 ? '/pricing' : '/', source: 'snap.js' },
            timestamp: new Date(Date.now() - (numEvents - e) * 600000),
          },
        });
      }

      // Assign hot leads
      if (l.score >= 70) {
        await prisma.assignment.create({
          data: { leadId: createdLead.id, userId: sdr1.id, reason: 'score_threshold' },
        });
      }
    }

    // Update org lead count
    await prisma.organization.update({
      where: { id: org.id },
      data: { leadCount: seedLeads.length },
    });

    console.log('✅ Sample leads + events + AI explanations seeded');
  }

  console.log('\n🎉 SignalSnap v2 database seeded successfully!');
  console.log('\n📋 Demo credentials:');
  console.log('   Admin:   admin@signalsnap.io   / admin123');
  console.log('   Manager: manager@signalsnap.io / manager123');
  console.log('   SDR:     sdr1@signalsnap.io    / sdr123');
  console.log('\n🏢 Demo org: SignalSnap Demo (PRO plan)');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
