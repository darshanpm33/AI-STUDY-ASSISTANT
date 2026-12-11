const mongoose = require('mongoose');

const flashcardSchema = new mongoose.Schema(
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
    noteId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Note',
      default: null,
    },
    topic: {
      type: String,
      required: true,
      trim: true,
      default: 'General',
    },
    front: { type: String, required: true, trim: true, maxlength: 500 },
    back: { type: String, required: true, trim: true, maxlength: 1500 },
    reviewCount: { type: Number, default: 0 },
    intervalDays: { type: Number, default: 1 },
    nextReviewAt: { type: Date, default: Date.now },
    lastReviewedAt: { type: Date, default: null },
    isMastered: { type: Boolean, default: false },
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

flashcardSchema.index({ userId: 1, nextReviewAt: 1 });

module.exports = mongoose.model('Flashcard', flashcardSchema);
