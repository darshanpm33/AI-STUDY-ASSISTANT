const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const redisService = require('../services/redis/redis.service');

const aiRateLimit = asyncHandler(async (req, res, next) => {
  const userId = String(req.user._id);
  const limit = env.aiRateLimitPerMin;
  const result = await redisService.checkAiRateLimit(userId, limit);

  res.setHeader('X-RateLimit-Limit', String(limit));
  res.setHeader('X-RateLimit-Remaining', String(result.remaining));

  if (!result.allowed) {
    throw new ApiError(
      429,
      `AI request rate limit exceeded (${limit} requests/minute). Please wait a moment and try again.`
    );
  }

  next();
});

module.exports = { aiRateLimit };
