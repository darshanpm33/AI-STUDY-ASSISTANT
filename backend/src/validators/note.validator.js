const Joi = require('joi');

const updateNoteSchema = Joi.object({
  title: Joi.string().trim().min(1).max(150).optional(),
  subjectId: Joi.string().hex().length(24).optional(),
}).min(1);

module.exports = {
  updateNoteSchema,
};
