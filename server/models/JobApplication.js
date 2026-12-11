const mongoose = require('mongoose');

const timelineEntrySchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    date: { type: Date, default: Date.now },
    note: { type: String, default: '' },
  },
  { _id: true }
);

const jobApplicationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    company: { type: String, required: true, trim: true },
    role: { type: String, required: true, trim: true },
    dateApplied: { type: Date, default: Date.now },
    status: {
      type: String,
      enum: [
        'bookmarked',
        'applied',
        'in-process',
        'interview',
        'negotiating',
        'offer',
        'rejected',
        'withdrawing',
      ],
      default: 'applied',
    },
    interest: {
      type: String,
      enum: ['considering', 'not-considering'],
      default: 'considering',
    },
    excitementLevel: { type: Number, min: 1, max: 5, default: 4 },
    location: { type: String, default: '', trim: true },
    salary: { type: String, default: '', trim: true },
    source: { type: String, default: 'LinkedIn', trim: true },
    employmentType: { type: String, default: 'Full-time', trim: true },
    jobLink: { type: String, default: '', trim: true },
    notes: { type: String, default: '' },
    tags: { type: [String], default: [] },
    interviewDate: { type: Date, default: null },
    colorTag: { type: String, default: '#4F46E5' },
    timeline: { type: [timelineEntrySchema], default: [] },
    documents: {
      resumeName: { type: String, default: '' },
      resumeUrl: { type: String, default: '' },
      coverLetterNote: { type: String, default: '' },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('JobApplication', jobApplicationSchema);
