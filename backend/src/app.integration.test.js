import { describe, expect, test } from '@jest/globals';
import request from 'supertest';
import { createApp } from './app.js';

const app = createApp();

describe('HTTP API contract', () => {
  test('health endpoint returns the standard success envelope', async () => {
    const response = await request(app).get('/api/health').expect(200);
    expect(response.body).toEqual({ success: true, data: { status: 'ok' } });
  });
  test('protected endpoint rejects requests without a token', async () => {
    const response = await request(app).get('/api/auth/me').expect(401);
    expect(response.body.success).toBe(false);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });
  test('registration validates input before reaching the database', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ name: 'A', password: 'short' })
      .expect(400);
    expect(response.body.success).toBe(false);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });
  test('unknown routes use the standard error envelope', async () => {
    const response = await request(app).get('/api/not-a-route').expect(404);
    expect(response.body).toEqual({
      success: false,
      error: { code: 'NOT_FOUND', message: 'API route not found' },
    });
  });
});
