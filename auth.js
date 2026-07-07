const { verifyAccessToken } = require('../utils/jwt');
const prisma = require('../config/prisma');

/**
 * Verifies the access token cookie and attaches the current user to req.user.
 * Also enforces that the account is still active (e.g. not deactivated after login).
 */
async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.accessToken;
    if (!token) {
      return res.status(401).json({ error: 'Not authenticated.' });
    }

    const payload = verifyAccessToken(token);

    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'Account is not active.' });
    }

    req.user = {
      id: user.id,
      username: user.username,
      role: user.role,
      canDelete: user.canDelete,
    };
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired session.' });
  }
}

module.exports = { requireAuth };
