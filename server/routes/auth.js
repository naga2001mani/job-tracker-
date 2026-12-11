const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { getJwtSecret, requireAuth } = require('../middleware/auth');
const { logActivity } = require('../utils/audit');

const router = express.Router();

function signToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role, username: user.username },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
}

// POST /api/auth/register — create new user account
router.post('/register', async (req, res) => {
  try {
    const { name, username, email, password } = req.body;
    if (!name?.trim() || !username?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ error: 'Name, username, email, and password are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    const normalizedUsername = username.toLowerCase().trim();
    const normalizedEmail = email.toLowerCase().trim();

    if (!/^[a-z0-9_.-]{3,30}$/.test(normalizedUsername)) {
      return res.status(400).json({
        error: 'Username must be 3-30 characters (letters, numbers, _, ., -).',
      });
    }

    const existing = await User.findOne({
      $or: [{ username: normalizedUsername }, { email: normalizedEmail }],
    });
    if (existing) {
      const conflict = existing.username === normalizedUsername ? 'Username' : 'Email';
      return res.status(409).json({ error: `${conflict} is already registered.` });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: name.trim(),
      username: normalizedUsername,
      email: normalizedEmail,
      passwordHash,
      role: 'user',
      status: 'active',
    });

    await logActivity({
      userId: user._id,
      actorUsername: user.username,
      action: 'USER_REGISTERED',
      targetType: 'auth',
      summary: `New user "${user.username}" created an account`,
    });

    const token = signToken(user);
    return res.status(201).json({ token, user: user.toSafeJSON() });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/login — sign in via username or email + password
router.post('/login', async (req, res) => {
  try {
    const { identifier, username, email, password, portal = 'user' } = req.body;
    const lookup = (identifier || username || email || '').toLowerCase().trim();
    if (!lookup || !password) {
      return res.status(400).json({ error: 'Username/email and password are required.' });
    }

    const user = await User.findOne({
      $or: [{ username: lookup }, { email: lookup }],
    });
    if (!user) {
      return res.status(401).json({ error: 'Invalid username/email or password.' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid username/email or password.' });
    }

    if (user.status === 'suspended') {
      return res.status(403).json({ error: 'Your account is suspended. Contact an administrator.' });
    }

    if (portal === 'admin' && user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied. Administrator credentials required.' });
    }
    if (portal === 'user' && user.role === 'admin') {
      return res.status(403).json({
        error: 'Administrator accounts must sign in through the Admin Login portal.',
      });
    }

    user.lastActiveAt = new Date();
    await user.save();

    await logActivity({
      userId: user._id,
      actorUsername: user.username,
      action: portal === 'admin' ? 'ADMIN_LOGIN' : 'USER_LOGIN',
      targetType: 'auth',
      summary: `${user.role === 'admin' ? 'Admin' : 'User'} "${user.username}" signed in`,
    });

    const token = signToken(user);
    return res.json({ token, user: user.toSafeJSON() });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/auth/me — get current authenticated user
router.get('/me', requireAuth, async (req, res) => {
  return res.json({ user: req.user.toSafeJSON() });
});

// PATCH /api/auth/profile — update current user's name, weeklyGoal, or password
router.patch('/profile', requireAuth, async (req, res) => {
  try {
    const { name, weeklyGoal, currentPassword, newPassword } = req.body;

    if (name !== undefined && name.trim()) {
      req.user.name = name.trim();
    }
    if (weeklyGoal !== undefined) {
      const parsed = Number(weeklyGoal);
      if (Number.isNaN(parsed) || parsed < 1 || parsed > 100) {
        return res.status(400).json({ error: 'Weekly goal must be between 1 and 100.' });
      }
      req.user.weeklyGoal = parsed;
    }
    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({ error: 'Current password is required to set a new password.' });
      }
      const valid = await bcrypt.compare(currentPassword, req.user.passwordHash);
      if (!valid) {
        return res.status(400).json({ error: 'Current password is incorrect.' });
      }
      if (newPassword.length < 6) {
        return res.status(400).json({ error: 'New password must be at least 6 characters.' });
      }
      req.user.passwordHash = await bcrypt.hash(newPassword, 10);
    }

    await req.user.save();
    return res.json({ user: req.user.toSafeJSON() });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;
