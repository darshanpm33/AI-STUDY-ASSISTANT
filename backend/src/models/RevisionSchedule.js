const mongoose = require('mongoose');

const revisionScheduleSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true,
      index: true,
    },
    topic: { type: String, required: true, trim: true },
    reason: { type: String, default: 'Flagged for revision' },
    priority: {
      type: String,
      enum: ['high', 'medium', 'low'],
      default: 'medium',
    },
    dueDate: { type: Date, required: true },
    intervalDays: { type: Number, default: 1 },
    status: {
      type: String,
      enum: ['pending', 'revised'],
      default: 'pending',
    },
    revisedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

revisionScheduleSchema.index({ userId: 1, status: 1, dueDate: 1 });

module.exports = mongoose.model('RevisionSchedule', revisionScheduleSchema);
