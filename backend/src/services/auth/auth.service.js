const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../../models/User');
const env = require('../../config/env');
const ApiError = require('../../utils/ApiError');

const signToken = (userId) => {
  if (!env.jwtSecret) {
    throw new ApiError(500, 'JWT secret is not configured');
  }
  return jwt.sign({ id: userId }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
};

const registerUser = async ({ name, email, password, targetExam = '', studyGoal = '' }) => {
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    passwordHash,
    targetExam,
    studyGoal,
  });

  const token = signToken(user._id.toString());
  return { user, token };
};

const loginUser = async ({ email, password }) => {
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const token = signToken(user._id.toString());
  const safeUser = user.toJSON ? user.toJSON() : user;
  return { user: safeUser, token };
};

const getProfile = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }
  return user;
};

const updateProfile = async (userId, updates) => {
  const allowedFields = ['name', 'targetExam', 'studyGoal', 'dailyStudyMinutes'];
  const sanitized = {};
  for (const key of allowedFields) {
    if (updates[key] !== undefined) {
      sanitized[key] = updates[key];
    }
  }

  const user = await User.findByIdAndUpdate(userId, sanitized, {
    new: true,
    runValidators: true,
  });

  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  return user;
};

module.exports = {
  registerUser,
  loginUser,
  getProfile,
  updateProfile,
  signToken,
};
