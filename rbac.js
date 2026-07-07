/**
 * Restricts a route to specific roles.
 * Usage: requireRole('ADMIN') or requireRole('ADMIN', 'STAFF')
 */
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'You do not have permission to perform this action.' });
    }
    next();
  };
}

/**
 * Allows delete only for Admins, or Staff who have been explicitly granted
 * delete permission (user.canDelete).
 */
function requireDeletePermission(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Not authenticated.' });
  }
  if (req.user.role === 'ADMIN' || req.user.canDelete) {
    return next();
  }
  return res.status(403).json({ error: 'You do not have permission to delete records.' });
}

module.exports = { requireRole, requireDeletePermission };
