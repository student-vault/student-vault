const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { requireDeletePermission, requireRole } = require('../middleware/rbac');
const {
  listStudents,
  getStudent,
  createStudent,
  updateStudent,
  deleteStudent,
  bulkDeleteStudents,
  revealCredential,
  generateCredential,
  exportStudentsCsv,
} = require('../controllers/studentController');

const router = express.Router();

router.use(requireAuth);

router.get('/export/csv', requireRole('ADMIN', 'STAFF'), exportStudentsCsv);
router.get('/generate-credential', generateCredential);
router.get('/', listStudents);
router.get('/:id', getStudent);
router.get('/:id/credential', revealCredential);

router.post('/', createStudent);
router.post('/bulk-delete', requireDeletePermission, bulkDeleteStudents);

router.put('/:id', updateStudent);

router.delete('/:id', requireDeletePermission, deleteStudent);

module.exports = router;
