/**
 * Tenant Middleware — SignalSnap v2
 * Attaches req.orgId from the authenticated user's organization.
 * All DB queries must be scoped by this orgId.
 */

const requireOrg = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  // organizationId is embedded in the JWT payload
  const orgId = req.user.organizationId;
  if (!orgId) {
    return res.status(403).json({ error: 'No organization associated with this account' });
  }

  req.orgId = orgId;
  next();
};

/**
 * Soft tenant — attaches orgId if present, but doesn't block if missing.
 * Used for pixel ingestion where anonymous traffic is allowed.
 */
const softTenant = (req, res, next) => {
  if (req.user?.organizationId) {
    req.orgId = req.user.organizationId;
  }
  next();
};

module.exports = { requireOrg, softTenant };
