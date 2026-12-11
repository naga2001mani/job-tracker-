const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    actorUsername: { type: String, default: 'system' },
    action: { type: String, required: true },
    targetType: {
      type: String,
      enum: ['auth', 'user', 'application', 'task', 'system'],
      default: 'system',
    },
    summary: { type: String, required: true },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ActivityLog', activityLogSchema);
