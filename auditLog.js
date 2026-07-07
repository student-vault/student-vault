const prisma = require('../config/prisma');

/**
 * Writes an entry to the ActivityLog table. Never throws — logging failures
 * should not block the primary request, but they are reported to the console.
 */
async function logActivity({ req, action, targetType, targetId, details }) {
  try {
    await prisma.activityLog.create({
      data: {
        action,
        userId: req.user?.id || null,
        targetType: targetType || null,
        targetId: targetId || null,
        details: details || null,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'] || null,
      },
    });
  } catch (err) {
    console.error('Failed to write activity log:', err);
  }
}

module.exports = { logActivity };
