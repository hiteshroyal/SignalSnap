/**
 * enrichment.service.js
 * 
 * Mock IP/domain enrichment service.
 * In production, replace with real providers (ipinfo.io, Clearbit, Hunter.io, etc.)
 * The interface stays identical — swap the implementation, not the callers.
 */

// Simulated company database for realistic mock data
const MOCK_COMPANY_DB = [
  { ipRange: '10.', company: 'Internal Network', domain: 'internal', industry: 'Internal', location: 'Local', city: 'Local', country: 'US', timezone: 'UTC', confidence: 0.3 },
  { ipRange: '192.168.1.', company: 'Acme Corporation', domain: 'acme.com', industry: 'Enterprise SaaS', location: 'San Francisco, CA', city: 'San Francisco', country: 'US', timezone: 'America/Los_Angeles', confidence: 0.92 },
  { ipRange: '192.168.2.', company: 'Vertex Labs', domain: 'vertexlabs.ai', industry: 'AI/ML', location: 'Seattle, WA', city: 'Seattle', country: 'US', timezone: 'America/Los_Angeles', confidence: 0.88 },
  { ipRange: '172.16.', company: 'Nexus Digital', domain: 'nexus.digital', industry: 'E-commerce', location: 'Austin, TX', city: 'Austin', country: 'US', timezone: 'America/Chicago', confidence: 0.85 },
];

const FALLBACK_COMPANIES = [
  { company: 'TechCorp Inc', domain: 'techcorp.com', industry: 'Technology', location: 'New York, NY', city: 'New York', country: 'US', timezone: 'America/New_York', confidence: 0.65 },
  { company: 'DataSystems LLC', domain: 'datasystems.io', industry: 'Data & Analytics', location: 'Chicago, IL', city: 'Chicago', country: 'US', timezone: 'America/Chicago', confidence: 0.60 },
  { company: 'CloudPeak Solutions', domain: 'cloudpeak.com', industry: 'Cloud Infrastructure', location: 'Denver, CO', city: 'Denver', country: 'US', timezone: 'America/Denver', confidence: 0.72 },
  { company: 'Meridian Software', domain: 'meridian.software', industry: 'Enterprise Software', location: 'Boston, MA', city: 'Boston', country: 'US', timezone: 'America/New_York', confidence: 0.68 },
  { company: 'Apex Digital Group', domain: 'apexdigital.com', industry: 'Digital Marketing', location: 'Los Angeles, CA', city: 'Los Angeles', country: 'US', timezone: 'America/Los_Angeles', confidence: 0.75 },
  { company: 'Ironclad Analytics', domain: 'ironclad.io', industry: 'Analytics', location: 'Seattle, WA', city: 'Seattle', country: 'US', timezone: 'America/Los_Angeles', confidence: 0.70 },
  { company: 'Helix Corp', domain: 'helix.co', industry: 'Biotech', location: 'San Diego, CA', city: 'San Diego', country: 'US', timezone: 'America/Los_Angeles', confidence: 0.80 },
  { company: 'Synapse Ventures', domain: 'synapse.vc', industry: 'Venture Capital', location: 'Palo Alto, CA', city: 'Palo Alto', country: 'US', timezone: 'America/Los_Angeles', confidence: 0.63 },
];

/**
 * Enrich a lead by IP address
 * @param {string} ip - The visitor's IP address
 * @returns {object} Enrichment data
 */
const enrichByIp = async (ip) => {
  try {
    // Simulate network latency (50-150ms)
    await new Promise((resolve) => setTimeout(resolve, 50 + Math.random() * 100));

    if (!ip) {
      return buildUnknownResult();
    }

    // Check mock DB first (for seeded IPs)
    for (const entry of MOCK_COMPANY_DB) {
      if (ip.startsWith(entry.ipRange)) {
        return {
          company: entry.company,
          domain: entry.domain,
          industry: entry.industry,
          location: entry.location,
          city: entry.city,
          country: entry.country,
          timezone: entry.timezone,
          confidence: entry.confidence,
          rawData: { source: 'mock_ipdb', ip },
        };
      }
    }

    // Random realistic company for unknown IPs
    const idx = Math.abs(hashIp(ip)) % FALLBACK_COMPANIES.length;
    const company = FALLBACK_COMPANIES[idx];

    return {
      ...company,
      rawData: { source: 'mock_fallback', ip },
    };
  } catch (err) {
    // Enrichment failure must NEVER break the pipeline
    console.error('Enrichment error (non-fatal):', err.message);
    return buildUnknownResult();
  }
};

/**
 * Enrich by email domain
 * @param {string} email
 */
const enrichByEmail = async (email) => {
  try {
    if (!email || !email.includes('@')) return null;

    const domain = email.split('@')[1].toLowerCase();

    // Check known domains
    const knownDomains = {
      'gmail.com': null,   // personal
      'yahoo.com': null,
      'hotmail.com': null,
      'outlook.com': null,
    };

    if (domain in knownDomains) return null;

    // Simulate async lookup
    await new Promise((resolve) => setTimeout(resolve, 30 + Math.random() * 70));

    // Generate company info from domain
    const companyName = domain
      .split('.')[0]
      .replace(/-/g, ' ')
      .split(' ')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');

    return {
      company: companyName,
      domain,
      industry: 'Technology',
      confidence: 0.80,
      rawData: { source: 'email_domain', domain },
    };
  } catch (err) {
    console.error('Email enrichment error (non-fatal):', err.message);
    return null;
  }
};

/**
 * Build result for unknown/unenrichable visitors
 */
const buildUnknownResult = () => ({
  company: null,
  domain: null,
  industry: null,
  location: null,
  city: null,
  country: null,
  timezone: null,
  confidence: 0,
  rawData: { source: 'unknown' },
});

/**
 * Simple stable hash for IP → consistent mock company assignment
 */
const hashIp = (ip) => {
  let hash = 0;
  for (let i = 0; i < ip.length; i++) {
    const char = ip.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32bit int
  }
  return Math.abs(hash);
};

module.exports = { enrichByIp, enrichByEmail };
