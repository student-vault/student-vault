const prisma = require('../config/prisma');
const { logActivity } = require('../middleware/auditLog');

async function getSettings(req, res, next) {
  try {
    const settings = await prisma.setting.upsert({
      where: { id: 'singleton' },
      update: {},
      create: { id: 'singleton' },
    });
    res.json({ data: settings });
  } catch (err) {
    next(err);
  }
}

async function updateSettings(req, res, next) {
  try {
    const { companyName, logoUrl, accentColor, sessionTimeoutMins, dailyBackupEnabled, dailyBackupHourUtc } =
      req.body;

    const settings = await prisma.setting.upsert({
      where: { id: 'singleton' },
      update: {
        ...(companyName !== undefined && { companyName }),
        ...(logoUrl !== undefined && { logoUrl }),
        ...(accentColor !== undefined && { accentColor }),
        ...(sessionTimeoutMins !== undefined && { sessionTimeoutMins }),
        ...(dailyBackupEnabled !== undefined && { dailyBackupEnabled }),
        ...(dailyBackupHourUtc !== undefined && { dailyBackupHourUtc }),
      },
      create: { id: 'singleton', companyName, logoUrl, accentColor },
    });

    await logActivity({ req, action: 'UPDATE_SETTINGS' });

    res.json({ data: settings });
  } catch (err) {
    next(err);
  }
}

module.exports = { getSettings, updateSettings };
