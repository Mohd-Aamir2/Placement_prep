const mongoose = require('mongoose');

// Generic per-user key/value store.
// Keys look like: "day:2026-07-09", "goals", "milestones", "taskConfig", "customSessions"
const progressSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    key: { type: String, required: true, maxlength: 200 },
    value: { type: String, required: true } // JSON-stringified payload
  },
  { timestamps: true }
);

// One value per (user, key)
progressSchema.index({ userId: 1, key: 1 }, { unique: true });

module.exports = mongoose.model('Progress', progressSchema);
