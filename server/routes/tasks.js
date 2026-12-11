const express = require('express');
const Task = require('../models/Task');
const { requireAuth } = require('../middleware/auth');
const { logActivity } = require('../utils/audit');

const router = express.Router();

router.use(requireAuth);

// GET /api/tasks
router.get('/', async (req, res) => {
  try {
    const tasks = await Task.find({ userId: req.user._id }).sort({
      completed: 1,
      dueDate: 1,
      createdAt: -1,
    });
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/tasks
router.post('/', async (req, res) => {
  try {
    const { title, dueDate, priority, applicationId } = req.body;
    if (!title?.trim()) {
      return res.status(400).json({ error: 'Task title is required.' });
    }
    const task = await Task.create({
      userId: req.user._id,
      title: title.trim(),
      dueDate: dueDate || new Date(),
      priority: priority || 'medium',
      applicationId: applicationId || null,
    });

    await logActivity({
      userId: req.user._id,
      actorUsername: req.user.username,
      action: 'TASK_CREATED',
      targetType: 'task',
      summary: `Added task "${task.title}" (${task.priority})`,
    });

    res.status(201).json(task);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PATCH /api/tasks/:id
router.patch('/:id', async (req, res) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, userId: req.user._id });
    if (!task) return res.status(404).json({ error: 'Task not found' });

    const allowed = ['title', 'dueDate', 'priority', 'completed', 'applicationId'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        task[key] = req.body[key];
      }
    }
    await task.save();

    res.json(task);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /api/tasks/:id
router.delete('/:id', async (req, res) => {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!task) return res.status(404).json({ error: 'Task not found' });
    res.json({ message: 'Task deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
