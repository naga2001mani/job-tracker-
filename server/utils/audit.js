const ActivityLog = require('../models/ActivityLog');

/**
 * Persists an audit/activity record without interrupting the calling request on failure.
 */
async function logActivity({
  userId = null,
  actorUsername = 'system',
  action,
  targetType = 'system',
  summary,
  metadata = {},
}) {
  try {
    await ActivityLog.create({
      userId,
      actorUsername,
      action,
      targetType,
      summary,
      metadata,
    });
  } catch (err) {
    console.error('ActivityLog write failed:', err.message);
  }
}

module.exports = { logActivity };
