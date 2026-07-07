const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');
const { listUsers, createUser, updateUser, deleteUser } = require('../controllers/userController');
const { listActivity, dashboardStats } = require('../controllers/activityLogController');
const { getSettings, updateSettings } = require('../controllers/settingsController');
const { listBackups, createBackup, restoreBackup } = require('../controllers/backupController');

const router = express.Router();

router.use(requireAuth);

// --- Dashboard ---
router.get('/dashboard/stats', dashboardStats);

// --- Activity log (admin only) ---
router.get('/activity-log', requireRole('ADMIN'), listActivity);

// --- User management (admin only) ---
router.get('/users', requireRole('ADMIN'), listUsers);
router.post('/users', requireRole('ADMIN'), createUser);
router.put('/users/:id', requireRole('ADMIN'), updateUser);
router.delete('/users/:id', requireRole('ADMIN'), deleteUser);

// --- Settings (admin only) ---
router.get('/settings', requireRole('ADMIN'), getSettings);
router.put('/settings', requireRole('ADMIN'), updateSettings);

// --- Backups (admin only) ---
router.get('/backups', requireRole('ADMIN'), listBackups);
router.post('/backups', requireRole('ADMIN'), createBackup);
router.post('/backups/:id/restore', requireRole('ADMIN'), restoreBackup);

module.exports = router;
