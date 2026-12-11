const Joi = require('joi');

const generateQuizSchema = Joi.object({
  subjectId: Joi.string().hex().length(24).required(),
  noteIds: Joi.array().items(Joi.string().hex().length(24)).optional(),
  title: Joi.string().trim().max(150).allow('').optional(),
  numQuestions: Joi.number().integer().min(3).max(20).default(5),
  difficulty: Joi.string().valid('easy', 'medium', 'hard', 'mixed').default('mixed'),
  questionType: Joi.string().valid('mcq', 'true_false', 'mixed').default('mcq'),
  timeLimitSeconds: Joi.number().integer().min(0).max(7200).default(0),
});

const submitQuizSchema = Joi.object({
  answers: Joi.array()
    .items(
      Joi.object({
        questionId: Joi.string().required(),
        selectedAnswer: Joi.string().allow('').required(),
      })
    )
    .required(),
  timeTakenSeconds: Joi.number().integer().min(0).max(86400).default(0),
});

module.exports = {
  generateQuizSchema,
  submitQuizSchema,
};
