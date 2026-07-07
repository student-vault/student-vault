const prisma = require('../config/prisma');

async function listActivity(req, res, next) {
  try {
    const { page = '1', pageSize = '50' } = req.query;
    const take = Math.min(Number(pageSize) || 50, 200);
    const skip = (Math.max(Number(page) || 1, 1) - 1) * take;

    const [total, logs] = await Promise.all([
      prisma.activityLog.count(),
      prisma.activityLog.findMany({
        orderBy: { createdAt: 'desc' },
        skip,
        take,
        include: { user: { select: { username: true, fullName: true } } },
      }),
    ]);

    res.json({ data: logs, page: Number(page), pageSize: take, total });
  } catch (err) {
    next(err);
  }
}

async function dashboardStats(req, res, next) {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [totalStudents, addedToday, updatedToday, lastBackup, recentActivity] =
      await Promise.all([
        prisma.student.count(),
        prisma.student.count({ where: { createdAt: { gte: startOfToday } } }),
        prisma.student.count({ where: { updatedAt: { gte: startOfToday } } }),
        prisma.backup.findFirst({ orderBy: { createdAt: 'desc' } }),
        prisma.activityLog.findMany({
          orderBy: { createdAt: 'desc' },
          take: 10,
          include: { user: { select: { username: true, fullName: true } } },
        }),
      ]);

    res.json({
      totalStudents,
      addedToday,
      updatedToday,
      lastBackupAt: lastBackup?.createdAt || null,
      recentActivity,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { listActivity, dashboardStats };
