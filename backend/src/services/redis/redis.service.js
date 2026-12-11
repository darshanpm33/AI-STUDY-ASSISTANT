const Redis = require('ioredis');
const env = require('../../config/env');

let client = null;
let isReady = false;

const getRedisClient = () => {
  if (!env.redisUrl || env.nodeEnv === 'test') {
    return null;
  }

  if (!client) {
    client = new Redis(env.redisUrl, {
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      lazyConnect: true,
      retryStrategy: (times) => (times > 3 ? null : Math.min(times * 200, 1000)),
    });

    client.on('ready', () => {
      isReady = true;
    });

    client.on('error', (err) => {
      isReady = false;
      if (env.nodeEnv !== 'test') {
        console.warn('Redis unavailable (falling back safely):', err.message);
      }
    });

    client.on('close', () => {
      isReady = false;
    });

    client.connect().catch(() => {
      isReady = false;
    });
  }

  return isReady ? client : null;
};

const getCache = async (key) => {
  const redis = getRedisClient();
  if (!redis) return null;
  try {
    const raw = await redis.get(key);
    return raw ? JSON.parse(raw) : null;
  } catch (_err) {
    return null;
  }
};

const setCache = async (key, value, ttlSeconds = 300) => {
  const redis = getRedisClient();
  if (!redis) return false;
  try {
    await redis.set(key, JSON.stringify(value), 'EX', ttlSeconds);
    return true;
  } catch (_err) {
    return false;
  }
};

const delCache = async (key) => {
  const redis = getRedisClient();
  if (!redis) return false;
  try {
    await redis.del(key);
    return true;
  } catch (_err) {
    return false;
  }
};

const checkAiRateLimit = async (userId, limitPerMin = env.aiRateLimitPerMin) => {
  const redis = getRedisClient();
  if (!redis) {
    return { allowed: true, remaining: limitPerMin, degraded: true };
  }

  const key = `rl:ai:${userId}`;
  try {
    const count = await redis.incr(key);
    if (count === 1) {
      await redis.expire(key, 60);
    }
    const remaining = Math.max(0, limitPerMin - count);
    return {
      allowed: count <= limitPerMin,
      remaining,
      limit: limitPerMin,
      degraded: false,
    };
  } catch (_err) {
    return { allowed: true, remaining: limitPerMin, degraded: true };
  }
};

module.exports = {
  getCache,
  setCache,
  delCache,
  checkAiRateLimit,
};
