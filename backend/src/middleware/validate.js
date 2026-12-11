const ApiError = require('../utils/ApiError');

const validate = (schema, property = 'body') => (req, res, next) => {
  const { error, value } = schema.validate(req[property], {
    abortEarly: false,
    stripUnknown: true,
  });

  if (error) {
    const details = error.details.map((d) => d.message.replace(/["]/g, ''));
    return next(new ApiError(400, 'Validation failed', details));
  }

  req[property] = value;
  return next();
};

module.exports = validate;
