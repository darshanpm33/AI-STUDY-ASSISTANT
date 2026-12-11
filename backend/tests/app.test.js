const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Subject = require('../src/models/Subject');
const Note = require('../src/models/Note');
const Flashcard = require('../src/models/Flashcard');
const QuizAttempt = require('../src/models/QuizAttempt');
const StudyPlan = require('../src/models/StudyPlan');
const aiClient = require('../src/services/ai/aiClient.service');
const { signToken } = require('../src/services/auth/auth.service');

jest.mock('../src/models/User');
jest.mock('../src/models/Subject');
jest.mock('../src/models/Note');
jest.mock('../src/models/Flashcard');
jest.mock('../src/models/QuizAttempt');
jest.mock('../src/models/StudyPlan');
jest.mock('../src/services/ai/aiClient.service', () => {
  const actual = jest.requireActual('../src/services/ai/aiClient.service');
  return {
    ...actual,
    chatCompletion: jest.fn(),
  };
});

describe('DARSH GPT App Integration & Security Suite (app.test.js)', () => {
  const userId = '507f1f77bcf86cd799439011';
  const subjectId = '507f1f77bcf86cd799439099';
  const token = signToken(userId);

  beforeEach(() => {
    jest.clearAllMocks();
    User.findById.mockResolvedValue({ _id: userId, name: 'Darsh', email: 'darsh@example.com' });
  });

  describe('Core App Middleware & Health', () => {
    it('returns 200 and Helmet security headers on GET /api/health', async () => {
      const res = await request(app).get('/api/health');
      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.headers['x-content-type-options']).toBe('nosniff');
    });

    it('returns 404 JSON envelope for unknown routes', async () => {
      const res = await request(app).get('/api/does-not-exist');
      expect(res.statusCode).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });

  describe('Protected Route Enforcement', () => {
    const protectedEndpoints = [
      ['get', '/api/subjects'],
      ['get', '/api/notes'],
      ['get', '/api/quizzes'],
      ['get', '/api/chat/conversations'],
      ['get', '/api/analytics/dashboard'],
      ['get', '/api/revision/flashcards'],
      ['get', '/api/revision/study-plans'],
    ];

    it.each(protectedEndpoints)('blocks unauthenticated %s %s with 401', async (method, path) => {
      const res = await request(app)[method](path);
      expect(res.statusCode).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe('Revision Flashcards & AI Study Plan Flow', () => {
    it('creates a flashcard and advances spaced-repetition interval on review', async () => {
      Subject.findOne.mockResolvedValue({ _id: subjectId, userId, name: 'OS' });
      Flashcard.create.mockResolvedValue({
        _id: '507f1f77bcf86cd799439044',
        userId,
        subjectId,
        topic: 'Paging',
        front: 'What is a TLB?',
        back: 'Translation Lookaside Buffer hardware cache.',
        intervalDays: 1,
        reviewCount: 0,
      });

      const createRes = await request(app)
        .post('/api/revision/flashcards')
        .set('Authorization', `Bearer ${token}`)
        .send({
          subjectId,
          topic: 'Paging',
          front: 'What is a TLB?',
          back: 'Translation Lookaside Buffer hardware cache.',
        });

      expect(createRes.statusCode).toBe(201);
      expect(createRes.body.data.flashcard.topic).toBe('Paging');

      const mockCard = {
        _id: '507f1f77bcf86cd799439044',
        userId,
        intervalDays: 1,
        reviewCount: 0,
        isMastered: false,
        save: jest.fn().mockResolvedValue(true),
      };
      Flashcard.findOne.mockResolvedValue(mockCard);

      const reviewRes = await request(app)
        .patch('/api/revision/flashcards/507f1f77bcf86cd799439044/review')
        .set('Authorization', `Bearer ${token}`)
        .send({ remembered: true });

      expect(reviewRes.statusCode).toBe(200);
      expect(mockCard.intervalDays).toBe(3);
      expect(mockCard.reviewCount).toBe(1);
    });

    it('generates a structured AI study plan from subject notes', async () => {
      Subject.findOne.mockResolvedValue({ _id: subjectId, userId, name: 'OS' });
      Note.find.mockReturnValue({
        select: jest.fn().mockReturnValue({
          limit: jest.fn().mockResolvedValue([
            { _id: 'n1', title: 'Virtual Memory', extractedText: 'Paging and TLB concepts.' },
          ]),
        }),
      });
      QuizAttempt.find.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          lean: jest.fn().mockResolvedValue([]),
        }),
      });

      aiClient.chatCompletion.mockResolvedValue(
        JSON.stringify({
          title: 'OS 3-Day Sprint',
          sessions: [
            {
              dayNumber: 1,
              dateLabel: 'Day 1',
              topic: 'Virtual Memory',
              activity: 'Revise paging & TLB notes and solve 5 MCQs',
              durationMinutes: 45,
            },
          ],
        })
      );

      StudyPlan.create.mockImplementation((doc) =>
        Promise.resolve({ ...doc, _id: '507f1f77bcf86cd799439066' })
      );

      const res = await request(app)
        .post('/api/revision/study-plans/generate')
        .set('Authorization', `Bearer ${token}`)
        .send({
          subjectId,
          goal: 'Master Virtual Memory before exam',
          dailyMinutes: 60,
          targetDate: new Date(Date.now() + 3 * 86400000).toISOString(),
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.data.plan.title).toBe('OS 3-Day Sprint');
      expect(res.body.data.plan.sessions).toHaveLength(1);
    });
  });
});
