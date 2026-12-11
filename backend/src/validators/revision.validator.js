const Joi = require('joi');

const createFlashcardSchema = Joi.object({
  subjectId: Joi.string().hex().length(24).required(),
  noteId: Joi.string().hex().length(24).allow(null).optional(),
  topic: Joi.string().trim().min(1).max(80).default('General'),
  front: Joi.string().trim().min(2).max(500).required(),
  back: Joi.string().trim().min(2).max(1500).required(),
});

const generateFlashcardsSchema = Joi.object({
  subjectId: Joi.string().hex().length(24).required(),
  noteId: Joi.string().hex().length(24).optional(),
  topic: Joi.string().trim().max(80).allow('').optional(),
  count: Joi.number().integer().min(3).max(15).default(6),
});

const reviewFlashcardSchema = Joi.object({
  remembered: Joi.boolean().required(),
});

const generateSummarySchema = Joi.object({
  subjectId: Joi.string().hex().length(24).required(),
  noteId: Joi.string().hex().length(24).optional(),
  topic: Joi.string().trim().max(80).allow('').optional(),
});

const generateStudyPlanSchema = Joi.object({
  subjectId: Joi.string().hex().length(24).required(),
  goal: Joi.string().trim().min(3).max(300).required(),
  dailyMinutes: Joi.number().integer().min(15).max(480).default(60),
  targetDate: Joi.date().iso().required(),
});

const updateStudyPlanSchema = Joi.object({
  title: Joi.string().trim().min(2).max(150).optional(),
  goal: Joi.string().trim().min(3).max(300).optional(),
  sessions: Joi.array()
    .items(
      Joi.object({
        _id: Joi.string().optional(),
        dayNumber: Joi.number().integer().min(1).required(),
        dateLabel: Joi.string().required(),
        topic: Joi.string().required(),
        activity: Joi.string().required(),
        durationMinutes: Joi.number().integer().min(10).required(),
        completed: Joi.boolean().required(),
      })
    )
    .optional(),
}).min(1);

module.exports = {
  createFlashcardSchema,
  generateFlashcardsSchema,
  reviewFlashcardSchema,
  generateSummarySchema,
  generateStudyPlanSchema,
  updateStudyPlanSchema,
};
