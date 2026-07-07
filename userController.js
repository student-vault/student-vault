const bcrypt = require('bcrypt');
const prisma = require('../config/prisma');
const { logActivity } = require('../middleware/auditLog');
const { ApiError } = require('../middleware/errorHandler');

function serializeUser(user) {
  const { passwordHash, ...safe } = user;
  return safe;
}

async function listUsers(req, res, next) {
  try {
    const users = await prisma.user.findMany({ orderBy: { createdAt: 'asc' } });
    res.json({ data: users.map(serializeUser) });
  } catch (err) {
    next(err);
  }
}

async function createUser(req, res, next) {
  try {
    const { username, password, fullName, role, canDelete } = req.body;

    if (!username || !password || !fullName) {
      throw new ApiError(400, 'Username, password, and full name are required.');
    }
    if (password.length < 10) {
      throw new ApiError(400, 'Password must be at least 10 characters.');
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        username,
        passwordHash,
        fullName,
        role: role === 'ADMIN' ? 'ADMIN' : 'STAFF',
        canDelete: Boolean(canDelete),
      },
    });

    await logActivity({ req, action: 'CREATE_USER', targetType: 'User', targetId: user.id });

    res.status(201).json({ data: serializeUser(user) });
  } catch (err) {
    next(err);
  }
}

async function updateUser(req, res, next) {
  try {
    const { fullName, role, canDelete, isActive, password } = req.body;

    const data = {
      ...(fullName !== undefined && { fullName }),
      ...(role !== undefined && { role: role === 'ADMIN' ? 'ADMIN' : 'STAFF' }),
      ...(canDelete !== undefined && { canDelete: Boolean(canDelete) }),
      ...(isActive !== undefined && { isActive: Boolean(isActive) }),
    };

    if (password) {
      if (password.length < 10) {
        throw new ApiError(400, 'Password must be at least 10 characters.');
      }
      data.passwordHash = await bcrypt.hash(password, 12);
    }

    const user = await prisma.user.update({ where: { id: req.params.id }, data });

    await logActivity({ req, action: 'UPDATE_USER', targetType: 'User', targetId: user.id });

    res.json({ data: serializeUser(user) });
  } catch (err) {
    next(err);
  }
}

async function deleteUser(req, res, next) {
  try {
    if (req.params.id === req.user.id) {
      throw new ApiError(400, 'You cannot delete your own account.');
    }
    const user = await prisma.user.delete({ where: { id: req.params.id } });
    await logActivity({ req, action: 'DELETE_USER', targetType: 'User', targetId: user.id });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

module.exports = { listUsers, createUser, updateUser, deleteUser };
