const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Subject = require('../src/models/Subject');
const Note = require('../src/models/Note');
const QuizAttempt = require('../src/models/QuizAttempt');
const redisService = require('../src/services/redis/redis.service');
const { computeAdaptiveFromAttempts } = require('../src/services/analytics/analytics.service');
const { signToken } = require('../src/services/auth/auth.service');

jest.mock('../src/models/User');
jest.mock('../src/models/Subject');
jest.mock('../src/models/Note');
jest.mock('../src/models/QuizAttempt');
jest.mock('../src/services/redis/redis.service', () => ({
  getCache: jest.fn(),
  setCache: jest.fn(),
  delCache: jest.fn(),
  checkAiRateLimit: jest.fn().mockResolvedValue({ allowed: true, remaining: 19, degraded: false }),
}));

describe('Adaptive Learning, Analytics & Redis', () => {
  const userId = '507f1f77bcf86cd799439011';
  const token = signToken(userId);

  beforeEach(() => {
    jest.clearAllMocks();
    User.findById.mockResolvedValue({ _id: userId, name: 'Darsh', email: 'darsh@example.com' });
    redisService.checkAiRateLimit.mockResolvedValue({ allowed: true, remaining: 19, degraded: false });
  });

  it('computes weak and strong topics accurately from quiz attempts', () => {
    const analysis = computeAdaptiveFromAttempts([
      {
        subjectId: { _id: 'sub1', name: 'ML' },
        score: 50,
        answers: [
          { topic: 'Gradient Descent', difficulty: 'medium', isCorrect: false },
          { topic: 'Gradient Descent', difficulty: 'hard', isCorrect: false },
          { topic: 'Linear Regression', difficulty: 'easy', isCorrect: true },
          { topic: 'Linear Regression', difficulty: 'easy', isCorrect: true },
        ],
      },
    ]);

    expect(analysis.weakTopics[0].topic).toBe('Gradient Descent');
    expect(analysis.weakTopics[0].accuracy).toBe(0);
    expect(analysis.strongTopics[0].topic).toBe('Linear Regression');
    expect(analysis.strongTopics[0].accuracy).toBe(100);
    expect(analysis.recommendations[0].type).toBe('revise_weak_topic');
  });

  it('serves dashboard analytics from Redis cache on cache hit', async () => {
    redisService.getCache.mockResolvedValue({
      summary: { totalSubjects: 2, totalNotes: 5, totalQuizzesAttempted: 3, averageScore: 82, bestScore: 95 },
      weakestTopics: [],
      strongestTopics: [],
      difficultyBreakdown: [],
      subjectPerformance: [],
      performanceTrends: [],
      recentActivity: [],
      recommendations: [],
    });

    const res = await request(app)
      .get('/api/analytics/dashboard')
      .set('Authorization', `Bearer ${token}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.data.fromCache).toBe(true);
    expect(Subject.countDocuments).not.toHaveBeenCalled();
  });

  it('computes analytics and caches for 300s on cache miss', async () => {
    redisService.getCache.mockResolvedValue(null);
    Subject.countDocuments.mockResolvedValue(1);
    Note.countDocuments.mockResolvedValue(2);
    QuizAttempt.find.mockReturnValue({
      populate: jest.fn().mockReturnValue({
        populate: jest.fn().mockReturnValue({
          sort: jest.fn().mockReturnValue({
            lean: jest.fn().mockResolvedValue([]),
          }),
        }),
      }),
    });

    const res = await request(app)
      .get('/api/analytics/dashboard')
      .set('Authorization', `Bearer ${token}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.data.fromCache).toBe(false);
    expect(redisService.setCache).toHaveBeenCalledWith(
      `dashboard:${userId}`,
      expect.any(Object),
      300
    );
  });

  it('blocks AI endpoints with 429 when Redis rate limit is exceeded', async () => {
    redisService.checkAiRateLimit.mockResolvedValue({ allowed: false, remaining: 0, degraded: false });

    const res = await request(app)
      .post('/api/chat/ask')
      .set('Authorization', `Bearer ${token}`)
      .send({ question: 'Explain paging' });

    expect(res.statusCode).toBe(429);
    expect(res.body.success).toBe(false);
  });
});
