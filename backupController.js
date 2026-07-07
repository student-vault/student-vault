const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const { promisify } = require('util');
const prisma = require('../config/prisma');
const { logActivity } = require('../middleware/auditLog');
const { ApiError } = require('../middleware/errorHandler');

const execFileAsync = promisify(execFile);

function getBackupDir() {
  const dir = process.env.BACKUP_DIR || './backups';
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

async function listBackups(req, res, next) {
  try {
    const backups = await prisma.backup.findMany({ orderBy: { createdAt: 'desc' } });
    res.json({ data: backups });
  } catch (err) {
    next(err);
  }
}

// Requires `pg_dump` to be available on PATH (see Dockerfile, which installs
// postgresql-client). Uses DATABASE_URL directly rather than parsing it apart.
async function createBackup(req, res, next) {
  try {
    const dir = getBackupDir();
    const fileName = `backup-${new Date().toISOString().replace(/[:.]/g, '-')}.dump`;
    const filePath = path.join(dir, fileName);

    await execFileAsync('pg_dump', ['--format=custom', '--file', filePath, process.env.DATABASE_URL]);

    const { size } = fs.statSync(filePath);

    const backup = await prisma.backup.create({
      data: {
        fileName,
        filePath,
        sizeBytes: size,
        createdById: req.user.id,
        isAutomatic: false,
      },
    });

    await logActivity({ req, action: 'CREATE_BACKUP', targetType: 'Backup', targetId: backup.id });

    res.status(201).json({ data: backup });
  } catch (err) {
    next(err);
  }
}

async function restoreBackup(req, res, next) {
  try {
    const backup = await prisma.backup.findUnique({ where: { id: req.params.id } });
    if (!backup) throw new ApiError(404, 'Backup not found.');
    if (!fs.existsSync(backup.filePath)) {
      throw new ApiError(410, 'Backup file no longer exists on disk.');
    }

    await execFileAsync('pg_restore', [
      '--clean',
      '--if-exists',
      '--dbname',
      process.env.DATABASE_URL,
      backup.filePath,
    ]);

    await logActivity({ req, action: 'RESTORE_BACKUP', targetType: 'Backup', targetId: backup.id });

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

module.exports = { listBackups, createBackup, restoreBackup };
