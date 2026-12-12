const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const JobApplication = require('../models/JobApplication');
const Task = require('../models/Task');
const ActivityLog = require('../models/ActivityLog');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { logActivity } = require('../utils/audit');

const router = express.Router();

router.use(requireAuth, requireAdmin);

function isPrimaryAdmin(userDoc) {
  const primaryUsername = (process.env.ADMIN_USERNAME || 'hp').toLowerCase().trim();
  return userDoc.username === primaryUsername;
}

// GET /api/admin/overview — platform KPIs, charts, top companies & skills
router.get('/overview', async (req, res) => {
  try {
    const [users, applications, recentLogs] = await Promise.all([
      User.find().sort({ createdAt: -1 }),
      JobApplication.find().sort({ createdAt: -1 }),
      ActivityLog.find().sort({ createdAt: -1 }).limit(12),
    ]);

    const statusCounts = {
      bookmarked: 0,
      applied: 0,
      'in-process': 0,
      interview: 0,
      negotiating: 0,
      offer: 0,
      rejected: 0,
      withdrawing: 0,
    };

    const companyMap = new Map();
    const skillMap = new Map();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dailyMap = new Map();

    for (let i = 13; i >= 0; i -= 1) {
      const d = new Date(today.getTime() - i * 86400000);
      const key = d.toISOString().slice(0, 10);
      dailyMap.set(key, {
        date: key,
        label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        applications: 0,
        users: 0,
      });
    }

    for (const app of applications) {
      if (statusCounts[app.status] !== undefined) {
        statusCounts[app.status] += 1;
      }
      if (app.company) {
        companyMap.set(app.company, (companyMap.get(app.company) || 0) + 1);
      }
      if (Array.isArray(app.tags)) {
        for (const tag of app.tags) {
          const clean = tag.trim();
          if (clean) skillMap.set(clean, (skillMap.get(clean) || 0) + 1);
        }
      }
      const key = new Date(app.createdAt).toISOString().slice(0, 10);
      if (dailyMap.has(key)) {
        dailyMap.get(key).applications += 1;
      }
    }

    for (const u of users) {
      const key = new Date(u.createdAt).toISOString().slice(0, 10);
      if (dailyMap.has(key)) {
        dailyMap.get(key).users += 1;
      }
    }

    const totalApps = applications.length;
    const interviewPlus = statusCounts.interview + statusCounts.negotiating + statusCounts.offer;
    const interviewRate = totalApps > 0 ? Math.round((interviewPlus / totalApps) * 100) : 0;

    const topCompanies = Array.from(companyMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, count]) => ({ name, count }));

    const topSkills = Array.from(skillMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([name, count]) => ({ name, count }));

    res.json({
      kpis: {
        totalUsers: users.length,
        activeUsers: users.filter((u) => u.status === 'active').length,
        suspendedUsers: users.filter((u) => u.status === 'suspended').length,
        totalApplications: totalApps,
        offersSecured: statusCounts.offer,
        interviewRate,
      },
      statusCounts,
      dailySeries: Array.from(dailyMap.values()),
      topCompanies,
      topSkills,
      recentLogs,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== USERS CRUD ====================

// GET /api/admin/users
router.get('/users', async (req, res) => {
  try {
    const filter = {};
    if (req.query.role && req.query.role !== 'all') filter.role = req.query.role;
    if (req.query.status && req.query.status !== 'all') filter.status = req.query.status;
    if (req.query.q) {
      const regex = new RegExp(req.query.q.trim(), 'i');
      filter.$or = [{ name: regex }, { username: regex }, { email: regex }];
    }

    const [users, appCounts, taskCounts] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }),
      JobApplication.aggregate([{ $group: { _id: '$userId', count: { $sum: 1 } } }]),
      Task.aggregate([{ $group: { _id: '$userId', count: { $sum: 1 } } }]),
    ]);

    const appCountMap = new Map(appCounts.map((c) => [String(c._id), c.count]));
    const taskCountMap = new Map(taskCounts.map((c) => [String(c._id), c.count]));

    res.json(
      users.map((u) => ({
        ...u.toSafeJSON(),
        applicationCount: appCountMap.get(String(u._id)) || 0,
        taskCount: taskCountMap.get(String(u._id)) || 0,
        isPrimaryAdmin: isPrimaryAdmin(u),
      }))
    );
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/admin/users/:id
router.get('/users/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const [applications, tasks] = await Promise.all([
      JobApplication.find({ userId: user._id }).sort({ createdAt: -1 }),
      Task.find({ userId: user._id }).sort({ createdAt: -1 }),
    ]);
    res.json({
      user: { ...user.toSafeJSON(), isPrimaryAdmin: isPrimaryAdmin(user) },
      applications,
      tasks,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/admin/users
router.post('/users', async (req, res) => {
  try {
    const { name, username, email, password, role = 'user', status = 'active', weeklyGoal = 5 } = req.body;
    if (!name?.trim() || !username?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ error: 'Name, username, email, and password are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const normalizedUsername = username.toLowerCase().trim();
    const normalizedEmail = email.toLowerCase().trim();

    const conflict = await User.findOne({
      $or: [{ username: normalizedUsername }, { email: normalizedEmail }],
    });
    if (conflict) {
      return res.status(409).json({ error: 'Username or email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const created = await User.create({
      name: name.trim(),
      username: normalizedUsername,
      email: normalizedEmail,
      passwordHash,
      role: ['user', 'admin'].includes(role) ? role : 'user',
      status: ['active', 'suspended'].includes(status) ? status : 'active',
      weeklyGoal: Number(weeklyGoal) || 5,
    });

    await logActivity({
      userId: req.user._id,
      actorUsername: req.user.username,
      action: 'ADMIN_USER_CREATED',
      targetType: 'user',
      summary: `Admin "${req.user.username}" created ${created.role} account "${created.username}"`,
      metadata: { targetUserId: created._id },
    });

    res.status(201).json({ ...created.toSafeJSON(), applicationCount: 0, taskCount: 0 });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PATCH /api/admin/users/:id
router.patch('/users/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const { name, username, email, role, status, weeklyGoal, password } = req.body;
    const primary = isPrimaryAdmin(user);

    if (primary) {
      if (role && role !== 'admin') {
        return res.status(400).json({ error: 'Primary admin role cannot be demoted.' });
      }
      if (status && status !== 'active') {
        return res.status(400).json({ error: 'Primary admin account cannot be suspended.' });
      }
      if (username && username.toLowerCase().trim() !== user.username) {
        return res.status(400).json({ error: 'Primary admin username is fixed.' });
      }
    }

    if (username && username.toLowerCase().trim() !== user.username) {
      const normalized = username.toLowerCase().trim();
      const dup = await User.findOne({ username: normalized, _id: { $ne: user._id } });
      if (dup) return res.status(409).json({ error: 'Username already in use.' });
      user.username = normalized;
    }
    if (email && email.toLowerCase().trim() !== user.email) {
      const normalized = email.toLowerCase().trim();
      const dup = await User.findOne({ email: normalized, _id: { $ne: user._id } });
      if (dup) return res.status(409).json({ error: 'Email already in use.' });
      user.email = normalized;
    }

    if (name !== undefined && name.trim()) user.name = name.trim();
    if (role && ['user', 'admin'].includes(role)) user.role = role;
    if (status && ['active', 'suspended'].includes(status)) user.status = status;
    if (weeklyGoal !== undefined) user.weeklyGoal = Math.min(100, Math.max(1, Number(weeklyGoal) || 5));

    if (password) {
      if (password.length < 6) {
        return res.status(400).json({ error: 'Reset password must be at least 6 characters.' });
      }
      user.passwordHash = await bcrypt.hash(password, 10);
    }

    await user.save();

    await logActivity({
      userId: req.user._id,
      actorUsername: req.user.username,
      action: 'ADMIN_USER_UPDATED',
      targetType: 'user',
      summary: `Admin "${req.user.username}" updated user "${user.username}"`,
      metadata: { targetUserId: user._id },
    });

    const applicationCount = await JobApplication.countDocuments({ userId: user._id });
    res.json({ ...user.toSafeJSON(), applicationCount, isPrimaryAdmin: isPrimaryAdmin(user) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /api/admin/users/:id
router.delete('/users/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    if (isPrimaryAdmin(user)) {
      return res.status(400).json({ error: 'Primary admin account cannot be deleted.' });
    }
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ error: 'You cannot delete your own active admin session.' });
    }

    await Promise.all([
      JobApplication.deleteMany({ userId: user._id }),
      Task.deleteMany({ userId: user._id }),
      User.findByIdAndDelete(user._id),
    ]);

    await logActivity({
      userId: req.user._id,
      actorUsername: req.user.username,
      action: 'ADMIN_USER_DELETED',
      targetType: 'user',
      summary: `Admin "${req.user.username}" deleted user "${user.username}" and their records`,
    });

    res.json({ message: 'User deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== GLOBAL APPLICATIONS CRUD ====================

// GET /api/admin/applications
router.get('/applications', async (req, res) => {
  try {
    const filter = {};
    if (req.query.status && req.query.status !== 'all') filter.status = req.query.status;
    if (req.query.userId && req.query.userId !== 'all') {
      filter.userId = req.query.userId === 'unassigned' ? null : req.query.userId;
    }
    if (req.query.q) {
      const regex = new RegExp(req.query.q.trim(), 'i');
      filter.$or = [{ company: regex }, { role: regex }, { location: regex }, { tags: regex }];
    }

    const apps = await JobApplication.find(filter)
      .populate('userId', 'name username email')
      .sort({ createdAt: -1 });
    res.json(apps);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/admin/applications
router.post('/applications', async (req, res) => {
  try {
    const payload = { ...req.body };
    if (!payload.userId) payload.userId = null;
    if (!Array.isArray(payload.timeline) || payload.timeline.length === 0) {
      payload.timeline = [
        {
          label: `Created by admin (${payload.status || 'applied'})`,
          date: payload.dateApplied || new Date(),
          note: 'Added via Admin Dashboard',
        },
      ];
    }

    const created = await JobApplication.create(payload);
    const populated = await JobApplication.findById(created._id).populate('userId', 'name username email');

    await logActivity({
      userId: req.user._id,
      actorUsername: req.user.username,
      action: 'ADMIN_APPLICATION_CREATED',
      targetType: 'application',
      summary: `Admin "${req.user.username}" created ${created.company} — ${created.role}`,
      metadata: { applicationId: created._id },
    });

    res.status(201).json(populated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PUT /api/admin/applications/:id
router.put('/applications/:id', async (req, res) => {
  try {
    const existing = await JobApplication.findById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Application not found' });

    const updates = { ...req.body };
    if (updates.userId === '') updates.userId = null;
    if (updates.status && updates.status !== existing.status && !updates.timeline) {
      existing.timeline.push({
        label: `Admin moved to ${updates.status}`,
        date: new Date(),
        note: `Updated from ${existing.status} to ${updates.status}`,
      });
      updates.timeline = existing.timeline;
    }

    const updated = await JobApplication.findByIdAndUpdate(req.params.id, updates, {
      returnDocument: 'after',
      runValidators: true,
    }).populate('userId', 'name username email');

    await logActivity({
      userId: req.user._id,
      actorUsername: req.user.username,
      action: 'ADMIN_APPLICATION_UPDATED',
      targetType: 'application',
      summary: `Admin "${req.user.username}" updated ${updated.company} — ${updated.role}`,
      metadata: { applicationId: updated._id },
    });

    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /api/admin/applications/:id
router.delete('/applications/:id', async (req, res) => {
  try {
    const deleted = await JobApplication.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Application not found' });

    await Task.deleteMany({ applicationId: deleted._id });

    await logActivity({
      userId: req.user._id,
      actorUsername: req.user.username,
      action: 'ADMIN_APPLICATION_DELETED',
      targetType: 'application',
      summary: `Admin "${req.user.username}" deleted ${deleted.company} — ${deleted.role}`,
    });

    res.json({ message: 'Application deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== AUDIT LOGS ====================

// GET /api/admin/audit-logs
router.get('/audit-logs', async (req, res) => {
  try {
    const filter = {};
    if (req.query.targetType && req.query.targetType !== 'all') {
      filter.targetType = req.query.targetType;
    }
    if (req.query.q) {
      const regex = new RegExp(req.query.q.trim(), 'i');
      filter.$or = [{ actorUsername: regex }, { action: regex }, { summary: regex }];
    }

    const logs = await ActivityLog.find(filter).sort({ createdAt: -1 }).limit(120);
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
