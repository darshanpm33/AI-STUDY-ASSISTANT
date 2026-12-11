const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'],
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    targetExam: {
      type: String,
      trim: true,
      maxlength: [100, 'Target exam cannot exceed 100 characters'],
      default: '',
    },
    studyGoal: {
      type: String,
      trim: true,
      maxlength: [250, 'Study goal cannot exceed 250 characters'],
      default: '',
    },
    dailyStudyMinutes: {
      type: Number,
      default: 60,
      min: [10, 'Daily study time must be at least 10 minutes'],
      max: [720, 'Daily study time cannot exceed 720 minutes'],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      },
    },
  }
);

userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

module.exports = mongoose.model('User', userSchema);
