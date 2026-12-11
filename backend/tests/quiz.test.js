const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Subject = require('../src/models/Subject');
const Note = require('../src/models/Note');
const Quiz = require('../src/models/Quiz');
const QuizAttempt = require('../src/models/QuizAttempt');
const aiClient = require('../src/services/ai/aiClient.service');
const { signToken } = require('../src/services/auth/auth.service');

jest.mock('../src/models/User');
jest.mock('../src/models/Subject');
jest.mock('../src/models/Note');
jest.mock('../src/models/Quiz');
jest.mock('../src/models/QuizAttempt');
jest.mock('../src/services/ai/aiClient.service', () => {
  const actual = jest.requireActual('../src/services/ai/aiClient.service');
  return {
    ...actual,
    chatCompletion: jest.fn(),
  };
});

describe('Quiz API (/api/quizzes)', () => {
  const userId = '507f1f77bcf86cd799439011';
  const subjectId = '507f1f77bcf86cd799439099';
  const token = signToken(userId);

  beforeEach(() => {
    jest.clearAllMocks();
    User.findById.mockResolvedValue({ _id: userId, name: 'Darsh', email: 'darsh@example.com' });
  });

  it('generates a quiz and strips correctAnswer and explanation from the response', async () => {
    Subject.findOne.mockResolvedValue({ _id: subjectId, userId, name: 'DBMS' });
    Note.find.mockReturnValue({
      select: jest.fn().mockReturnValue({
        limit: jest.fn().mockResolvedValue([
          { _id: 'n1', title: 'Normalization', extractedText: '3NF removes transitive dependencies.' },
        ]),
      }),
    });

    aiClient.chatCompletion.mockResolvedValue(
      JSON.stringify({
        title: 'DBMS Normalization Quiz',
        questions: [
          {
            prompt: 'Which normal form removes transitive dependencies?',
            type: 'mcq',
            options: ['1NF', '2NF', '3NF', '4NF'],
            correctAnswer: '3NF',
            explanation: '3NF eliminates transitive functional dependencies.',
            difficulty: 'medium',
            topic: 'Normalization',
          },
        ],
      })
    );

    Quiz.create.mockImplementation((doc) =>
      Promise.resolve({
        ...doc,
        _id: '507f1f77bcf86cd799439077',
        questions: doc.questions.map((q, i) => ({ ...q, _id: `q_${i}` })),
      })
    );

    const res = await request(app)
      .post('/api/quizzes/generate')
      .set('Authorization', `Bearer ${token}`)
      .send({ subjectId, numQuestions: 3, difficulty: 'medium' });

    expect(res.statusCode).toBe(201);
    expect(res.body.data.quiz.questions).toHaveLength(1);
    expect(res.body.data.quiz.questions[0].correctAnswer).toBeUndefined();
    expect(res.body.data.quiz.questions[0].explanation).toBeUndefined();
  });

  it('grades quiz submission server-side and returns review with explanations', async () => {
    const quizId = '507f1f77bcf86cd799439077';
    Quiz.findOne.mockResolvedValue({
      _id: quizId,
      userId,
      subjectId,
      questions: [
        {
          _id: 'q_1',
          prompt: 'What is 2+2?',
          options: ['3', '4', '5', '6'],
          correctAnswer: '4',
          explanation: 'Basic arithmetic',
          topic: 'Math',
          difficulty: 'easy',
        },
        {
          _id: 'q_2',
          prompt: 'SQL stands for?',
          options: ['Structured Query Language', 'Simple Query List', 'None', 'All'],
          correctAnswer: 'Structured Query Language',
          explanation: 'Standard database query language',
          topic: 'SQL',
          difficulty: 'easy',
        },
      ],
    });

    QuizAttempt.create.mockImplementation((doc) => Promise.resolve({ ...doc, _id: 'attempt_1' }));

    const res = await request(app)
      .post(`/api/quizzes/${quizId}/submit`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        answers: [
          { questionId: 'q_1', selectedAnswer: '4' },
          { questionId: 'q_2', selectedAnswer: 'Simple Query List' },
        ],
        timeTakenSeconds: 45,
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.data.attempt.score).toBe(50);
    expect(res.body.data.attempt.correctCount).toBe(1);
    expect(res.body.data.review[0].isCorrect).toBe(true);
    expect(res.body.data.review[1].correctAnswer).toBe('Structured Query Language');
  });

  it('returns 502 if AI returns malformed JSON', async () => {
    Subject.findOne.mockResolvedValue({ _id: subjectId, userId, name: 'DBMS' });
    Note.find.mockReturnValue({
      select: jest.fn().mockReturnValue({
        limit: jest.fn().mockResolvedValue([
          { _id: 'n1', title: 'Normalization', extractedText: '3NF removes transitive dependencies.' },
        ]),
      }),
    });
    aiClient.chatCompletion.mockResolvedValue('not valid json at all');

    const res = await request(app)
      .post('/api/quizzes/generate')
      .set('Authorization', `Bearer ${token}`)
      .send({ subjectId, numQuestions: 3 });

    expect(res.statusCode).toBe(502);
    expect(res.body.success).toBe(false);
  });
});
