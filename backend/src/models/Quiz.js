const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  prompt: { type: String, required: true, trim: true },
  type: { type: String, enum: ['mcq', 'true_false'], default: 'mcq' },
  options: { type: [String], required: true },
  correctAnswer: { type: String, required: true },
  explanation: { type: String, default: '' },
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
  topic: { type: String, required: true, trim: true, default: 'General' },
});

const quizSchema = new mongoose.Schema(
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
    noteIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Note' }],
    title: { type: String, required: true, trim: true, maxlength: 150 },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard', 'mixed'],
      default: 'mixed',
    },
    questionType: {
      type: String,
      enum: ['mcq', 'true_false', 'mixed'],
      default: 'mcq',
    },
    timeLimitSeconds: { type: Number, default: 0, min: 0 },
    questions: { type: [questionSchema], required: true },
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

quizSchema.index({ userId: 1, subjectId: 1, createdAt: -1 });

module.exports = mongoose.model('Quiz', quizSchema);
