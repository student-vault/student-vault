const prisma = require('../config/prisma');
const { encryptCredential, decryptCredential } = require('../utils/encryption');
const { logActivity } = require('../middleware/auditLog');
const { ApiError } = require('../middleware/errorHandler');
const { getIO } = require('../config/socket');

// Broadcasts a lightweight change notification (never the record itself, and
// never credential data) so every connected client knows to refetch.
function broadcastStudentChange(type, studentId) {
  try {
    getIO().to('app').emit('students:changed', { type, id: studentId });
  } catch (err) {
    // Socket layer not initialized (e.g. in tests) — safe to ignore.
  }
}

// Fields returned to the client by default. Credential fields are always
// excluded here — they are only ever exposed via the explicit reveal endpoint.
function serializeStudent(student) {
  const { credentialCiphertext, credentialIv, credentialAuthTag, ...safe } = student;
  return { ...safe, hasCredential: Boolean(credentialCiphertext) };
}

async function listStudents(req, res, next) {
  try {
    const {
      page = '1',
      pageSize = '25',
      search = '',
      sortBy = 'createdAt',
      sortDir = 'desc',
      filter = '',
    } = req.query;

    const take = Math.min(Number(pageSize) || 25, 100);
    const skip = (Math.max(Number(page) || 1, 1) - 1) * take;

    const allowedSortFields = ['firstName', 'surname', 'email', 'dob', 'createdAt', 'updatedAt'];
    const orderField = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
    const orderDir = sortDir === 'asc' ? 'asc' : 'desc';

    const where = { AND: [] };

    if (search) {
      where.AND.push({
        OR: [
          { firstName: { contains: search, mode: 'insensitive' } },
          { surname: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
          { phone: { contains: search, mode: 'insensitive' } },
          { address: { contains: search, mode: 'insensitive' } },
          { notes: { contains: search, mode: 'insensitive' } },
        ],
      });
    }

    if (filter === 'recently-added') {
      where.AND.push({ createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } });
    } else if (filter === 'recently-updated') {
      where.AND.push({ updatedAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } });
    } else if (filter?.startsWith('birthday-month-')) {
      const month = Number(filter.split('-').pop());
      if (month >= 1 && month <= 12) {
        // Prisma doesn't support extracting month directly in a portable filter,
        // so this is handled with a raw query for accuracy.
        const students = await prisma.$queryRawUnsafe(
          `SELECT * FROM "Student" WHERE EXTRACT(MONTH FROM dob) = $1 ORDER BY "${orderField}" ${orderDir}`,
          month
        );
        return res.json({
          data: students.map(serializeStudent),
          page: 1,
          pageSize: students.length,
          total: students.length,
        });
      }
    }

    const whereClause = where.AND.length ? where : {};

    const [total, students] = await Promise.all([
      prisma.student.count({ where: whereClause }),
      prisma.student.findMany({
        where: whereClause,
        orderBy: { [orderField]: orderDir },
        skip,
        take,
      }),
    ]);

    res.json({
      data: students.map(serializeStudent),
      page: Number(page),
      pageSize: take,
      total,
    });
  } catch (err) {
    next(err);
  }
}

async function getStudent(req, res, next) {
  try {
    const student = await prisma.student.findUnique({ where: { id: req.params.id } });
    if (!student) throw new ApiError(404, 'Student not found.');
    res.json({ data: serializeStudent(student) });
  } catch (err) {
    next(err);
  }
}

async function createStudent(req, res, next) {
  try {
    const { firstName, surname, email, password, dob, phone, address, notes } = req.body;

    if (!firstName || !surname || !email) {
      throw new ApiError(400, 'First name, surname, and email are required.');
    }

    let credentialFields = {};
    if (password) {
      credentialFields = encryptCredential(password);
    }

    const student = await prisma.student.create({
      data: {
        firstName,
        surname,
        email,
        phone: phone || null,
        dob: dob ? new Date(dob) : null,
        address: address || null,
        notes: notes || null,
        ...credentialFields,
        createdById: req.user.id,
        updatedById: req.user.id,
      },
    });

    await logActivity({
      req,
      action: 'CREATE_STUDENT',
      targetType: 'Student',
      targetId: student.id,
    });

    broadcastStudentChange('created', student.id);

    res.status(201).json({ data: serializeStudent(student) });
  } catch (err) {
    next(err);
  }
}

async function updateStudent(req, res, next) {
  try {
    const { firstName, surname, email, password, dob, phone, address, notes } = req.body;

    let credentialFields = {};
    if (password) {
      credentialFields = encryptCredential(password);
    }

    const student = await prisma.student.update({
      where: { id: req.params.id },
      data: {
        ...(firstName !== undefined && { firstName }),
        ...(surname !== undefined && { surname }),
        ...(email !== undefined && { email }),
        ...(phone !== undefined && { phone }),
        ...(dob !== undefined && { dob: dob ? new Date(dob) : null }),
        ...(address !== undefined && { address }),
        ...(notes !== undefined && { notes }),
        ...credentialFields,
        updatedById: req.user.id,
      },
    });

    await logActivity({
      req,
      action: 'UPDATE_STUDENT',
      targetType: 'Student',
      targetId: student.id,
    });

    broadcastStudentChange('updated', student.id);

    res.json({ data: serializeStudent(student) });
  } catch (err) {
    next(err);
  }
}

async function deleteStudent(req, res, next) {
  try {
    const student = await prisma.student.delete({ where: { id: req.params.id } });
    await logActivity({
      req,
      action: 'DELETE_STUDENT',
      targetType: 'Student',
      targetId: student.id,
      details: `${student.firstName} ${student.surname}`,
    });
    broadcastStudentChange('deleted', student.id);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

async function bulkDeleteStudents(req, res, next) {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      throw new ApiError(400, 'ids must be a non-empty array.');
    }

    const result = await prisma.student.deleteMany({ where: { id: { in: ids } } });

    await logActivity({
      req,
      action: 'BULK_DELETE_STUDENTS',
      targetType: 'Student',
      details: `count=${result.count}`,
    });

    broadcastStudentChange('bulk-deleted', null);

    res.json({ ok: true, count: result.count });
  } catch (err) {
    next(err);
  }
}

// Reveals a student's stored credential. Only reachable by roles permitted in the
// route definition, and every call is written to the audit log — this is the
// single choke point through which plaintext credentials can ever leave the server.
async function revealCredential(req, res, next) {
  try {
    const student = await prisma.student.findUnique({ where: { id: req.params.id } });
    if (!student) throw new ApiError(404, 'Student not found.');
    if (!student.credentialCiphertext) {
      return res.json({ password: null });
    }

    const password = decryptCredential(student);

    await logActivity({
      req,
      action: 'VIEW_STUDENT_CREDENTIAL',
      targetType: 'Student',
      targetId: student.id,
    });

    res.json({ password });
  } catch (err) {
    next(err);
  }
}

async function generateCredential(req, res, next) {
  try {
    const { generatePassword } = require('../utils/password');
    const password = generatePassword(14);
    res.json({ password });
  } catch (err) {
    next(err);
  }
}

async function exportStudentsCsv(req, res, next) {
  try {
    const students = await prisma.student.findMany({ orderBy: { surname: 'asc' } });

    const header = [
      'First Name',
      'Surname',
      'Email',
      'Phone',
      'Date of Birth',
      'Date Added',
      'Last Updated',
    ];

    const escapeCsv = (val) => {
      if (val === null || val === undefined) return '';
      const str = String(val);
      return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
    };

    const rows = students.map((s) =>
      [
        s.firstName,
        s.surname,
        s.email,
        s.phone,
        s.dob ? s.dob.toISOString().slice(0, 10) : '',
        s.createdAt.toISOString().slice(0, 10),
        s.updatedAt.toISOString().slice(0, 10),
      ]
        .map(escapeCsv)
        .join(',')
    );

    const csv = [header.join(','), ...rows].join('\n');

    await logActivity({ req, action: 'EXPORT_STUDENTS', details: `count=${students.length}` });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="students.csv"');
    res.send(csv);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listStudents,
  getStudent,
  createStudent,
  updateStudent,
  deleteStudent,
  bulkDeleteStudents,
  revealCredential,
  generateCredential,
  exportStudentsCsv,
};
