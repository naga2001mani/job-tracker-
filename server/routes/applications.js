const express = require('express');
const JobApplication = require('../models/JobApplication');
const Task = require('../models/Task');
const { requireAuth } = require('../middleware/auth');
const { logActivity } = require('../utils/audit');

const router = express.Router();

router.use(requireAuth);

function canAccessApplication(appDoc, user) {
  if (!appDoc) return false;
  if (user.role === 'admin') return true;
  return appDoc.userId && appDoc.userId.toString() === user._id.toString();
}

// CREATE
router.post('/', async (req, res) => {
  try {
    const payload = { ...req.body, userId: req.user._id };
    if (!Array.isArray(payload.timeline) || payload.timeline.length === 0) {
      payload.timeline = [
        {
          label: `Status: ${payload.status || 'applied'}`,
          date: payload.dateApplied || new Date(),
          note: 'Application added to tracker',
        },
      ];
    }

    const application = new JobApplication(payload);
    await application.save();

    await logActivity({
      userId: req.user._id,
      actorUsername: req.user.username,
      action: 'APPLICATION_CREATED',
      targetType: 'application',
      summary: `Added ${application.company} — ${application.role} (${application.status})`,
      metadata: { applicationId: application._id },
    });

    res.status(201).json(application);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// POST /api/applications/seed-samples — optional one-click starter data for a user
router.post('/seed-samples', async (req, res) => {
  try {
    const now = Date.now();
    const day = 86400000;
    const sampleApps = [
      {
        userId: req.user._id,
        company: 'Anthropic',
        role: 'Software Engineer',
        status: 'interview',
        interest: 'considering',
        excitementLevel: 5,
        location: 'San Francisco, CA',
        salary: '$190k - $240k',
        source: 'Referral',
        employmentType: 'Full-time',
        dateApplied: new Date(now - 6 * day),
        interviewDate: new Date(now + 4 * day),
        tags: ['Python', 'Distributed Systems', 'ML', 'System Design'],
        notes: 'Two rounds scheduled: system design + coding.',
        colorTag: '#6D28D9',
        timeline: [
          { label: 'Applied via Referral', date: new Date(now - 6 * day), note: 'Referred by staff engineer' },
          { label: 'Technical Interview Scheduled', date: new Date(now - 2 * day), note: 'System design + coding rounds' },
        ],
      },
      {
        userId: req.user._id,
        company: 'OpenAI',
        role: 'ML Engineer',
        status: 'in-process',
        interest: 'considering',
        excitementLevel: 5,
        location: 'Remote (US/EU)',
        salary: '$210k - $260k',
        source: 'Company Site',
        employmentType: 'Full-time',
        dateApplied: new Date(now - 9 * day),
        tags: ['Python', 'PyTorch', 'LLMs'],
        notes: 'Technical assessment sent.',
        colorTag: '#D97706',
        timeline: [{ label: 'Assessment Sent', date: new Date(now - 4 * day), note: '72-hour coding challenge' }],
      },
      {
        userId: req.user._id,
        company: 'Linear',
        role: 'Senior Frontend Engineer',
        status: 'offer',
        interest: 'considering',
        excitementLevel: 5,
        location: 'Remote',
        salary: '$185k + Equity',
        source: 'LinkedIn',
        employmentType: 'Full-time',
        dateApplied: new Date(now - 18 * day),
        tags: ['TypeScript', 'React', 'Electron', 'GraphQL'],
        notes: 'Received offer, evaluating compensation.',
        colorTag: '#047857',
        timeline: [{ label: 'Offer Received', date: new Date(now - 1 * day), note: 'Comp package under review' }],
      },
      {
        userId: req.user._id,
        company: 'Vercel',
        role: 'DevEx Engineer',
        status: 'applied',
        interest: 'considering',
        excitementLevel: 4,
        location: 'Hybrid / Remote',
        salary: '$165k - $195k',
        source: 'Referral',
        employmentType: 'Full-time',
        dateApplied: new Date(now - 3 * day),
        tags: ['Node.js', 'TypeScript', 'CI/CD', 'Docker'],
        notes: 'Applied through referral.',
        colorTag: '#1D4ED8',
      },
      {
        userId: req.user._id,
        company: 'Figma',
        role: 'Product Engineer',
        status: 'rejected',
        interest: 'not-considering',
        excitementLevel: 3,
        location: 'San Francisco, CA',
        salary: '$175k - $205k',
        source: 'LinkedIn',
        employmentType: 'Full-time',
        dateApplied: new Date(now - 14 * day),
        tags: ['React', 'TypeScript', 'WebGL', 'CSS'],
        notes: 'No feedback provided.',
        colorTag: '#B91C1C',
      },
      {
        userId: req.user._id,
        company: 'Notion',
        role: 'Full Stack Engineer',
        status: 'bookmarked',
        interest: 'considering',
        excitementLevel: 4,
        location: 'New York, NY',
        salary: '$170k - $210k',
        source: 'LinkedIn',
        employmentType: 'Full-time',
        dateApplied: new Date(now - 1 * day),
        tags: ['React', 'TypeScript', 'Node.js', 'PostgreSQL'],
        notes: 'Tailoring resume before submitting.',
        colorTag: '#C2410C',
      },
    ];

    const createdApps = await JobApplication.insertMany(sampleApps);
    const sampleTasks = [
      {
        userId: req.user._id,
        applicationId: createdApps[0]._id,
        title: 'Prepare Anthropic system design notes and mock round',
        dueDate: new Date(now + 2 * day),
        priority: 'high',
        completed: false,
      },
      {
        userId: req.user._id,
        applicationId: createdApps[1]._id,
        title: 'Submit OpenAI technical assessment before deadline',
        dueDate: new Date(now + 1 * day),
        priority: 'high',
        completed: false,
      },
      {
        userId: req.user._id,
        applicationId: createdApps[2]._id,
        title: 'Review Linear offer equity breakdown & reply',
        dueDate: new Date(now + 3 * day),
        priority: 'medium',
        completed: false,
      },
    ];
    await Task.insertMany(sampleTasks);

    await logActivity({
      userId: req.user._id,
      actorUsername: req.user.username,
      action: 'SAMPLES_LOADED',
      targetType: 'application',
      summary: `Loaded ${createdApps.length} sample job applications and ${sampleTasks.length} tasks`,
    });

    return res.status(201).json({ applications: createdApps });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// READ ALL (for current user)
router.get('/', async (req, res) => {
  try {
    const filter = { userId: req.user._id };
    if (req.query.status && req.query.status !== 'all') {
      filter.status = req.query.status;
    }
    if (req.query.interest && req.query.interest !== 'all') {
      filter.interest = req.query.interest;
    }
    if (req.query.q) {
      const regex = new RegExp(req.query.q.trim(), 'i');
      filter.$or = [{ company: regex }, { role: regex }, { location: regex }, { tags: regex }];
    }

    const applications = await JobApplication.find(filter).sort({ createdAt: -1 });
    res.json(applications);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// READ ONE
router.get('/:id', async (req, res) => {
  try {
    const application = await JobApplication.findById(req.params.id);
    if (!application) return res.status(404).json({ error: 'Not found' });
    if (!canAccessApplication(application, req.user)) {
      return res.status(403).json({ error: 'Access denied' });
    }
    res.json(application);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// UPDATE
router.put('/:id', async (req, res) => {
  try {
    const existing = await JobApplication.findById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Not found' });
    if (!canAccessApplication(existing, req.user)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const updates = { ...req.body };
    delete updates.userId;

    if (updates.status && updates.status !== existing.status && !updates.timeline) {
      existing.timeline.push({
        label: `Moved to ${updates.status}`,
        date: new Date(),
        note: `Status updated from ${existing.status} to ${updates.status}`,
      });
      updates.timeline = existing.timeline;
    }

    const application = await JobApplication.findByIdAndUpdate(req.params.id, updates, {
      returnDocument: 'after',
      runValidators: true,
    });

    await logActivity({
      userId: req.user._id,
      actorUsername: req.user.username,
      action: 'APPLICATION_UPDATED',
      targetType: 'application',
      summary: `Updated ${application.company} — ${application.role} (${application.status})`,
      metadata: { applicationId: application._id },
    });

    res.json(application);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE
router.delete('/:id', async (req, res) => {
  try {
    const existing = await JobApplication.findById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Not found' });
    if (!canAccessApplication(existing, req.user)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    await JobApplication.findByIdAndDelete(req.params.id);
    await Task.deleteMany({ applicationId: existing._id, userId: existing.userId });

    await logActivity({
      userId: req.user._id,
      actorUsername: req.user.username,
      action: 'APPLICATION_DELETED',
      targetType: 'application',
      summary: `Deleted ${existing.company} — ${existing.role}`,
    });

    res.json({ message: 'Deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
