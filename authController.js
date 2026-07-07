const bcrypt = require('bcrypt');
const prisma = require('../config/prisma');
const {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
} = require('../utils/jwt');
const { logActivity } = require('../middleware/auditLog');

const REFRESH_COOKIE_NAME = 'refreshToken';
const ACCESS_COOKIE_NAME = 'accessToken';

function cookieOptions(maxAgeMs) {
  return {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === 'true',
    sameSite: 'strict',
    domain: process.env.COOKIE_DOMAIN || undefined,
    maxAge: maxAgeMs,
  };
}

async function login(req, res, next) {
  try {
    const { username, password, rememberMe } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required.' });
    }

    const user = await prisma.user.findUnique({ where: { username } });

    // Use a generic error message so we don't reveal whether the username exists.
    if (!user || !user.isActive) {
      await logActivity({ req, action: 'LOGIN_FAILED', details: `username=${username}` });
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatches) {
      await logActivity({ req, action: 'LOGIN_FAILED', details: `username=${username}` });
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    const accessToken = signAccessToken(user);
    const refreshToken = signRefreshToken(user);

    const refreshExpiresMs = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 7 * 24 * 60 * 60 * 1000;

    await prisma.refreshToken.create({
      data: {
        tokenHash: hashToken(refreshToken),
        userId: user.id,
        expiresAt: new Date(Date.now() + refreshExpiresMs),
      },
    });

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    res.cookie(ACCESS_COOKIE_NAME, accessToken, cookieOptions(15 * 60 * 1000));
    res.cookie(REFRESH_COOKIE_NAME, refreshToken, cookieOptions(refreshExpiresMs));

    req.user = { id: user.id }; // for logActivity
    await logActivity({ req, action: 'LOGIN' });

    return res.json({
      user: {
        id: user.id,
        username: user.username,
        fullName: user.fullName,
        role: user.role,
        canDelete: user.canDelete,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function refresh(req, res, next) {
  try {
    const token = req.cookies?.[REFRESH_COOKIE_NAME];
    if (!token) return res.status(401).json({ error: 'No refresh token provided.' });

    const payload = verifyRefreshToken(token);
    const tokenHash = hashToken(token);

    const stored = await prisma.refreshToken.findUnique({ where: { tokenHash } });
    if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
      return res.status(401).json({ error: 'Session expired. Please log in again.' });
    }

    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'Account is not active.' });
    }

    const accessToken = signAccessToken(user);
    res.cookie(ACCESS_COOKIE_NAME, accessToken, cookieOptions(15 * 60 * 1000));

    return res.json({ ok: true });
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired refresh token.' });
  }
}

async function logout(req, res, next) {
  try {
    const token = req.cookies?.[REFRESH_COOKIE_NAME];
    if (token) {
      const tokenHash = hashToken(token);
      await prisma.refreshToken
        .updateMany({ where: { tokenHash }, data: { revokedAt: new Date() } })
        .catch(() => {});
    }

    res.clearCookie(ACCESS_COOKIE_NAME);
    res.clearCookie(REFRESH_COOKIE_NAME);

    await logActivity({ req, action: 'LOGOUT' });
    return res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

async function me(req, res, next) {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) return res.status(404).json({ error: 'User not found.' });
    return res.json({
      user: {
        id: user.id,
        username: user.username,
        fullName: user.fullName,
        role: user.role,
        canDelete: user.canDelete,
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { login, refresh, logout, me };
