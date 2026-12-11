const express = require('express');
const JobApplication = require('../models/JobApplication');
const Task = require('../models/Task');
const ActivityLog = require('../models/ActivityLog');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

function buildDailySeries(docs, days = 14) {
  const countsByDay = new Map();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(today.getTime() - i * 86400000);
    const key = d.toISOString().slice(0, 10);
    countsByDay.set(key, {
      date: key,
      label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      count: 0,
    });
  }

  for (const doc of docs) {
    const dt = new Date(doc.dateApplied || doc.createdAt);
    const key = dt.toISOString().slice(0, 10);
    if (countsByDay.has(key)) {
      countsByDay.get(key).count += 1;
    }
  }
  return Array.from(countsByDay.values());
}

// GET /api/analytics/user
router.get('/user', async (req, res) => {
  try {
    const [applications, tasks, recentActivity] = await Promise.all([
      JobApplication.find({ userId: req.user._id }).sort({ createdAt: -1 }),
      Task.find({ userId: req.user._id, completed: false }).sort({ dueDate: 1 }).limit(8),
      ActivityLog.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(12),
    ]);

    const statusCounts = {
      total: applications.length,
      bookmarked: 0,
      applied: 0,
      'in-process': 0,
      interview: 0,
      negotiating: 0,
      offer: 0,
      rejected: 0,
      withdrawing: 0,
    };
    for (const app of applications) {
      if (statusCounts[app.status] !== undefined) {
        statusCounts[app.status] += 1;
      }
    }

    const weekAgo = new Date(Date.now() - 7 * 86400000);
    const weeklyCount = applications.filter((a) => new Date(a.createdAt) >= weekAgo).length;

    const upcomingInterviews = applications
      .filter((a) => a.interviewDate && new Date(a.interviewDate) >= new Date(Date.now() - 86400000))
      .sort((a, b) => new Date(a.interviewDate) - new Date(b.interviewDate))
      .slice(0, 5);

    const activeResponses =
      statusCounts['in-process'] +
      statusCounts.interview +
      statusCounts.negotiating +
      statusCounts.offer;
    const responseRate =
      applications.length > 0 ? Math.round((activeResponses / applications.length) * 100) : 0;

    res.json({
      statusCounts,
      weeklyProgress: {
        current: weeklyCount,
        goal: req.user.weeklyGoal || 5,
      },
      responseRate,
      dailySeries: buildDailySeries(applications, 14),
      upcomingInterviews,
      pendingTasks: tasks,
      recentActivity,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
