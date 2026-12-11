const request = require('supertest');
const app = require('../src/app');

describe('Health Check API', () => {
  it('GET /api/health returns 200 and service status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.service).toBe('darsh-gpt-backend');
  });

  it('GET /api/unknown returns 404 JSON error', async () => {
    const res = await request(app).get('/api/unknown');
    expect(res.statusCode).toBe(404);
    expect(res.body.success).toBe(false);
  });
});
