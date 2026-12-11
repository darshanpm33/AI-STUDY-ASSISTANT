const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../src/app');
const User = require('../src/models/User');

jest.mock('../src/models/User');

describe('Auth API (/api/auth)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user and returns a JWT without passwordHash', async () => {
      User.findOne.mockResolvedValue(null);
      User.create.mockResolvedValue({
        _id: 'user_123',
        name: 'Darsh',
        email: 'darsh@example.com',
        targetExam: 'GATE CS',
      });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Darsh',
        email: 'darsh@example.com',
        password: 'StrongPassword123',
        targetExam: 'GATE CS',
      });

      expect(res.statusCode).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeTruthy();
      expect(res.body.data.user.email).toBe('darsh@example.com');
      expect(res.body.data.user.passwordHash).toBeUndefined();
    });

    it('rejects duplicate email registration with 409', async () => {
      User.findOne.mockResolvedValue({ _id: 'existing_1', email: 'darsh@example.com' });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Darsh',
        email: 'darsh@example.com',
        password: 'StrongPassword123',
      });

      expect(res.statusCode).toBe(409);
      expect(res.body.success).toBe(false);
    });

    it('rejects invalid input with 400', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'D',
        email: 'not-an-email',
        password: '123',
      });

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.errors.length).toBeGreaterThan(0);
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in with valid credentials and returns JWT', async () => {
      const hash = await bcrypt.hash('StrongPassword123', 10);
      User.findOne.mockReturnValue({
        select: jest.fn().mockResolvedValue({
          _id: 'user_123',
          name: 'Darsh',
          email: 'darsh@example.com',
          passwordHash: hash,
          comparePassword: (pw) => bcrypt.compare(pw, hash),
          toJSON: () => ({ _id: 'user_123', name: 'Darsh', email: 'darsh@example.com' }),
        }),
      });

      const res = await request(app).post('/api/auth/login').send({
        email: 'darsh@example.com',
        password: 'StrongPassword123',
      });

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeTruthy();
    });

    it('rejects invalid password with 401', async () => {
      const hash = await bcrypt.hash('StrongPassword123', 10);
      User.findOne.mockReturnValue({
        select: jest.fn().mockResolvedValue({
          _id: 'user_123',
          email: 'darsh@example.com',
          passwordHash: hash,
          comparePassword: (pw) => bcrypt.compare(pw, hash),
        }),
      });

      const res = await request(app).post('/api/auth/login').send({
        email: 'darsh@example.com',
        password: 'WrongPassword',
      });

      expect(res.statusCode).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/auth/me', () => {
    it('blocks unauthorized requests with 401', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.statusCode).toBe(401);
    });

    it('returns current user when valid JWT is provided', async () => {
      User.findOne.mockResolvedValue(null);
      User.create.mockResolvedValue({
        _id: 'user_123',
        name: 'Darsh',
        email: 'darsh@example.com',
      });

      const regRes = await request(app).post('/api/auth/register').send({
        name: 'Darsh',
        email: 'darsh@example.com',
        password: 'StrongPassword123',
      });

      const token = regRes.body.data.token;
      User.findById.mockResolvedValue({
        _id: 'user_123',
        name: 'Darsh',
        email: 'darsh@example.com',
      });

      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(meRes.statusCode).toBe(200);
      expect(meRes.body.data.user.email).toBe('darsh@example.com');
    });
  });
});
