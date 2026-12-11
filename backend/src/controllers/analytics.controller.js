const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const analyticsService = require('../services/analytics/analytics.service');
const redisService = require('../services/redis/redis.service');

const DASHBOARD_TTL_SECONDS = 300; // 5 minutes

const getDashboard = asyncHandler(async (req, res) => {
  const cacheKey = `dashboard:${req.user._id}`;
  const cached = await redisService.getCache(cacheKey);
  if (cached) {
    return res
      .status(200)
      .json(new ApiResponse(200, { ...cached, fromCache: true }, 'Dashboard analytics fetched (cached)'));
  }

  const analytics = await analyticsService.getDashboardAnalytics(req.user._id);
  await redisService.setCache(cacheKey, analytics, DASHBOARD_TTL_SECONDS);

  return res
    .status(200)
    .json(new ApiResponse(200, { ...analytics, fromCache: false }, 'Dashboard analytics fetched'));
});

module.exports = { getDashboard };
