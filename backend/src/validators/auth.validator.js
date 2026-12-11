const Joi = require('joi');

const registerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(80).required(),
  email: Joi.string().trim().lowercase().email().required(),
  password: Joi.string().min(8).max(128).required(),
  targetExam: Joi.string().trim().max(100).allow('').optional(),
  studyGoal: Joi.string().trim().max(250).allow('').optional(),
});

const loginSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().required(),
  password: Joi.string().required(),
});

const updateProfileSchema = Joi.object({
  name: Joi.string().trim().min(2).max(80).optional(),
  targetExam: Joi.string().trim().max(100).allow('').optional(),
  studyGoal: Joi.string().trim().max(250).allow('').optional(),
  dailyStudyMinutes: Joi.number().integer().min(10).max(720).optional(),
}).min(1);

module.exports = {
  registerSchema,
  loginSchema,
  updateProfileSchema,
};
