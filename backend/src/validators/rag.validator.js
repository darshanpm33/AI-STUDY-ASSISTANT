const Joi = require('joi');

const createConversationSchema = Joi.object({
  title: Joi.string().trim().min(1).max(150).optional(),
  subjectId: Joi.string().hex().length(24).allow(null).optional(),
  noteIds: Joi.array().items(Joi.string().hex().length(24)).optional(),
});

const askQuestionSchema = Joi.object({
  conversationId: Joi.string().hex().length(24).optional(),
  subjectId: Joi.string().hex().length(24).allow(null).optional(),
  noteIds: Joi.array().items(Joi.string().hex().length(24)).optional(),
  question: Joi.string().trim().min(2).max(2000).required(),
});

module.exports = {
  createConversationSchema,
  askQuestionSchema,
};
