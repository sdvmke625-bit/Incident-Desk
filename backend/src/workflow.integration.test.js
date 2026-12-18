import { afterAll, beforeAll, beforeEach, describe, expect, test } from '@jest/globals';
import request from 'supertest';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from './app.js';
import { User } from './models/User.js';
import { Incident } from './models/Incident.js';
import { TimelineEvent } from './models/TimelineEvent.js';
import { ActionItem } from './models/ActionItem.js';
import { AuditLog } from './models/AuditLog.js';

const app = createApp();
let mongo;
let responderToken;
let adminToken;
let incidentId;

beforeAll(async () => {
  process.env.JWT_SECRET = 'test-secret-for-incidentdesk-only-please-change';
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Incident.deleteMany({}),
    TimelineEvent.deleteMany({}),
    ActionItem.deleteMany({}),
    AuditLog.deleteMany({}),
  ]);
  const [responderHash, adminHash] = await Promise.all([
    bcrypt.hash('responder-password-123', 4),
    bcrypt.hash('admin-password-12345', 4),
  ]);
  await User.create([
    {
      name: 'Riya Responder',
      email: 'riya@example.test',
      passwordHash: responderHash,
      role: 'responder',
    },
    { name: 'Ari Admin', email: 'ari@example.test', passwordHash: adminHash, role: 'admin' },
    {
      name: 'Sam Other',
      email: 'sam@example.test',
      passwordHash: responderHash,
      role: 'responder',
    },
  ]);
  const [responder, admin] = await Promise.all([
    request(app)
      .post('/api/auth/login')
      .send({ email: 'riya@example.test', password: 'responder-password-123' })
      .expect(200),
    request(app)
      .post('/api/auth/login')
      .send({ email: 'ari@example.test', password: 'admin-password-12345' })
      .expect(200),
  ]);
  responderToken = responder.body.data.token;
  adminToken = admin.body.data.token;
  incidentId = undefined;
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

describe('authenticated incident lifecycle', () => {
  test('registers a responder and refuses public role elevation', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'New Responder',
        email: 'new@example.test',
        password: 'long-password-123',
        role: 'admin',
      })
      .expect(201);
    expect(response.body.data.user.role).toBe('responder');
    expect(response.body.data.user.passwordHash).toBeUndefined();
  });

  test('creates, investigates, resolves, reopens, and closes with timeline and audit history', async () => {
    const created = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${responderToken}`)
      .send({
        title: 'Payment API latency',
        description: 'Payment requests are slower than normal.',
        service: 'payments',
        severity: 'SEV-2',
      })
      .expect(201);
    incidentId = created.body.data._id;
    expect(created.body.data.status).toBe('OPEN');
    expect(created.body.data.incidentNumber).toMatch(/^INC-\d{8}-[A-Z0-9]{5}$/);

    await request(app)
      .post(`/api/incidents/${incidentId}/transitions`)
      .set('Authorization', `Bearer ${responderToken}`)
      .send({ status: 'RESOLVED', note: 'skip' })
      .expect(409);
    await request(app)
      .post(`/api/incidents/${incidentId}/transitions`)
      .set('Authorization', `Bearer ${responderToken}`)
      .send({ status: 'INVESTIGATING' })
      .expect(200);
    await request(app)
      .post(`/api/incidents/${incidentId}/transitions`)
      .set('Authorization', `Bearer ${responderToken}`)
      .send({ status: 'IDENTIFIED' })
      .expect(409);
    await request(app)
      .patch(`/api/incidents/${incidentId}/root-cause`)
      .set('Authorization', `Bearer ${responderToken}`)
      .send({
        summary: 'A connection pool limit was too low.',
        category: 'Capacity',
        impact: 'Some payment requests timed out.',
        contributingFactors: ['Traffic increased'],
      })
      .expect(200);
    await request(app)
      .post(`/api/incidents/${incidentId}/timeline`)
      .set('Authorization', `Bearer ${responderToken}`)
      .send({ message: 'Raised the connection pool limit in staging.' })
      .expect(201);
    await request(app)
      .post(`/api/incidents/${incidentId}/transitions`)
      .set('Authorization', `Bearer ${responderToken}`)
      .send({ status: 'IDENTIFIED' })
      .expect(200);
    await request(app)
      .post(`/api/incidents/${incidentId}/transitions`)
      .set('Authorization', `Bearer ${responderToken}`)
      .send({ status: 'MITIGATED' })
      .expect(409);
    await request(app)
      .post(`/api/incidents/${incidentId}/transitions`)
      .set('Authorization', `Bearer ${responderToken}`)
      .send({ status: 'MITIGATED', note: 'Raised the configured connection pool limit.' })
      .expect(200);
    await request(app)
      .post(`/api/incidents/${incidentId}/transitions`)
      .set('Authorization', `Bearer ${responderToken}`)
      .send({ status: 'RESOLVED' })
      .expect(409);
    await request(app)
      .post(`/api/incidents/${incidentId}/transitions`)
      .set('Authorization', `Bearer ${responderToken}`)
      .send({ status: 'RESOLVED', note: 'Validated normal response times after the pool change.' })
      .expect(200);

    const action = await request(app)
      .post(`/api/incidents/${incidentId}/action-items`)
      .set('Authorization', `Bearer ${responderToken}`)
      .send({ title: 'Add pool saturation alert', priority: 'HIGH' })
      .expect(201);
    expect(action.body.data.status).toBe('TODO');
    const completed = await request(app)
      .patch(`/api/action-items/${action.body.data._id}`)
      .set('Authorization', `Bearer ${responderToken}`)
      .send({ status: 'DONE' })
      .expect(200);
    expect(completed.body.data.completedAt).toBeTruthy();
    const report = await request(app)
      .get(`/api/incidents/${incidentId}/postmortem`)
      .set('Authorization', `Bearer ${responderToken}`)
      .expect(200);
    expect(report.body.data.markdown).toContain('Payment API latency');
    expect(report.body.data.markdown).toContain('Add pool saturation alert');

    await request(app)
      .post(`/api/incidents/${incidentId}/transitions`)
      .set('Authorization', `Bearer ${responderToken}`)
      .send({ status: 'INVESTIGATING' })
      .expect(409);
    const reopened = await request(app)
      .post(`/api/incidents/${incidentId}/transitions`)
      .set('Authorization', `Bearer ${responderToken}`)
      .send({
        status: 'INVESTIGATING',
        note: 'A new timeout report requires another investigation.',
      })
      .expect(200);
    expect(reopened.body.data.resolvedAt).toBeFalsy();
    const finalStatuses = [
      ['IDENTIFIED', undefined],
      ['MITIGATED', 'Adjusted the pool setting.'],
      ['RESOLVED', 'Confirmed recovery.'],
      ['CLOSED', undefined],
    ];
    for (const [status, note] of finalStatuses)
      await request(app)
        .post(`/api/incidents/${incidentId}/transitions`)
        .set('Authorization', `Bearer ${responderToken}`)
        .send({ status, ...(note ? { note } : {}) })
        .expect(200);
    await request(app)
      .post(`/api/incidents/${incidentId}/transitions`)
      .set('Authorization', `Bearer ${responderToken}`)
      .send({ status: 'INVESTIGATING', note: 'try to reopen' })
      .expect(409);

    const timeline = await request(app)
      .get(`/api/incidents/${incidentId}/timeline`)
      .set('Authorization', `Bearer ${responderToken}`)
      .expect(200);
    expect(timeline.body.data.some((event) => event.type === 'STATUS_CHANGE')).toBe(true);
    expect(timeline.body.data.some((event) => event.type === 'NOTE')).toBe(true);
    const audit = await request(app)
      .get(`/api/incidents/${incidentId}/audit`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(audit.body.data.some((row) => row.action === 'STATUS_CHANGED')).toBe(true);
    expect(audit.body.data.some((row) => row.action === 'ACTION_ITEM_UPDATED')).toBe(true);
    expect((await Incident.findById(incidentId)).status).toBe('CLOSED');
  });

  test('enforces incident ownership and admin-only reporting', async () => {
    const created = await request(app)
      .post('/api/incidents')
      .set('Authorization', `Bearer ${responderToken}`)
      .send({
        title: 'Order queue delay',
        description: 'Queue processing has fallen behind.',
        service: 'orders',
        severity: 'SEV-3',
      })
      .expect(201);
    const other = await request(app)
      .post('/api/auth/login')
      .send({ email: 'sam@example.test', password: 'responder-password-123' })
      .expect(200);
    await request(app)
      .get(`/api/incidents/${created.body.data._id}`)
      .set('Authorization', `Bearer ${other.body.data.token}`)
      .expect(403);
    await request(app)
      .get('/api/analytics/summary')
      .set('Authorization', `Bearer ${other.body.data.token}`)
      .expect(403);
    const analytics = await request(app)
      .get('/api/analytics/summary')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(analytics.body.data.total).toBe(1);
    expect(analytics.body.data.bySeverity['SEV-3']).toBe(1);
  });
});
