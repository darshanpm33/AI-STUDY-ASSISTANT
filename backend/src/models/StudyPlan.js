const mongoose = require('mongoose');

const studySessionSchema = new mongoose.Schema({
  dayNumber: { type: Number, required: true },
  dateLabel: { type: String, required: true },
  topic: { type: String, required: true, trim: true },
  activity: { type: String, required: true, trim: true },
  durationMinutes: { type: Number, required: true, min: 10 },
  completed: { type: Boolean, default: false },
});

const studyPlanSchema = new mongoose.Schema(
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
    title: { type: String, required: true, trim: true, maxlength: 150 },
    goal: { type: String, required: true, trim: true, maxlength: 300 },
    dailyMinutes: { type: Number, required: true, min: 10, max: 720 },
    targetDate: { type: Date, required: true },
    weakTopicsSnapshot: { type: [String], default: [] },
    sessions: { type: [studySessionSchema], default: [] },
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

studyPlanSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('StudyPlan', studyPlanSchema);
