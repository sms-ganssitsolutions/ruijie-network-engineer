import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import type { Express } from 'express';

// A real secret must be in place before any token is signed/verified.
process.env.JWT_SECRET = 'test-secret-integration';

let app: Express;

const ADMIN = { username: 'test_admin', password: 'admin-pw' };
const STORE = { username: 'test_store', password: 'store-pw' };

beforeAll(async () => {
  const { initializeDatabase, getDb } = await import('../src/config/database.js');
  const { createApp } = await import('../src/app.js');

  initializeDatabase();
  const db = getDb();

  // Seed two dedicated test users (idempotent on the unique username).
  const stmt = db.prepare(
    `INSERT OR IGNORE INTO users (username, password_hash, role, full_name, email)
     VALUES (?, ?, ?, ?, ?)`
  );
  stmt.run(ADMIN.username, bcrypt.hashSync(ADMIN.password, 10), 'admin', 'Test Admin', 'a@test.local');
  stmt.run(STORE.username, bcrypt.hashSync(STORE.password, 10), 'store_manager', 'Test Store', 's@test.local');

  app = createApp();
});

async function tokenFor(creds: { username: string; password: string }): Promise<string> {
  const res = await request(app).post('/api/v1/auth/login').send(creds);
  expect(res.status).toBe(200);
  return res.body.token as string;
}

describe('health & public endpoints', () => {
  it('GET /api/v1/health is public and reports healthy', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('healthy');
    expect(res.body.database.status).toBe('healthy');
  });

  it('GET /api/v1 is public', async () => {
    const res = await request(app).get('/api/v1');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('operational');
  });
});

describe('authentication', () => {
  it('rejects login with a wrong password (401)', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ username: ADMIN.username, password: 'nope' });
    expect(res.status).toBe(401);
    expect(res.body.token).toBeUndefined();
  });

  it('rejects login for an unknown user (401, no user enumeration)', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ username: 'does-not-exist', password: 'x' });
    expect(res.status).toBe(401);
  });

  it('400s when credentials are missing', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({});
    expect(res.status).toBe(400);
  });

  it('issues a token and user on valid credentials', async () => {
    const res = await request(app).post('/api/v1/auth/login').send(ADMIN);
    expect(res.status).toBe(200);
    expect(typeof res.body.token).toBe('string');
    expect(res.body.user).toMatchObject({ username: ADMIN.username, role: 'admin' });
  });

  it('GET /api/v1/auth/me returns the current user with a token', async () => {
    const token = await tokenFor(ADMIN);
    const res = await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ username: ADMIN.username, role: 'admin' });
  });
});

describe('route protection', () => {
  it('GET /api/v1/branches requires a token (401)', async () => {
    const res = await request(app).get('/api/v1/branches');
    expect(res.status).toBe(401);
  });

  it('GET /api/v1/branches succeeds with a valid token', async () => {
    const token = await tokenFor(ADMIN);
    const res = await request(app).get('/api/v1/branches').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it('POST /api/v1/ai/diagnose requires a token (401)', async () => {
    const res = await request(app).post('/api/v1/ai/diagnose').send({ category: 'pos' });
    expect(res.status).toBe(401);
  });

  it('forbids a store_manager from applying a template (403)', async () => {
    const token = await tokenFor(STORE);
    const res = await request(app)
      .post('/api/v1/branches/1/apply-standard-template')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
  });
});


describe('PSK redaction', () => {
  let branchId: number;

  beforeAll(async () => {
    const admin = await tokenFor(ADMIN);
    const created = await request(app)
      .post('/api/v1/branches')
      .set('Authorization', `Bearer ${admin}`)
      .send({ name: 'PSK Test Branch', address: '1 Test St', city: 'Testville', state: 'TS', zip: '00000' });
    expect(created.status).toBe(201);
    branchId = created.body.id;

    const applied = await request(app)
      .post(`/api/v1/branches/${branchId}/apply-standard-template`)
      .set('Authorization', `Bearer ${admin}`);
    expect(applied.status).toBe(200);
  });

  it('returns PSKs to an admin', async () => {
    const token = await tokenFor(ADMIN);
    const res = await request(app).get(`/api/v1/branches/${branchId}/ssids`).set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.some((s: { psk_value: string | null }) => s.psk_value)).toBe(true);
  });

  it('redacts PSKs from /:id/ssids for a store_manager', async () => {
    const token = await tokenFor(STORE);
    const res = await request(app).get(`/api/v1/branches/${branchId}/ssids`).set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body.every((s: { psk_value: string | null }) => s.psk_value === null)).toBe(true);
  });

  it('redacts PSKs from /:id for a store_manager but not an admin', async () => {
    const store = await request(app)
      .get(`/api/v1/branches/${branchId}`)
      .set('Authorization', `Bearer ${await tokenFor(STORE)}`);
    expect(store.status).toBe(200);
    expect(store.body.ssids.every((s: { psk_value: string | null }) => s.psk_value === null)).toBe(true);

    const admin = await request(app)
      .get(`/api/v1/branches/${branchId}`)
      .set('Authorization', `Bearer ${await tokenFor(ADMIN)}`);
    expect(admin.body.ssids.some((s: { psk_value: string | null }) => s.psk_value)).toBe(true);
  });
});

describe('information disclosure', () => {
  it('health check does not expose the database path', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.body.database.path).toBeUndefined();
  });
});

describe('rate limiting', () => {
  it('blocks a client after too many failed logins, and reports 429', async () => {
    const { createApp } = await import('../src/app.js');
    const limited = createApp({ rateLimit: { loginMax: 3, apiMax: 1000 } });

    for (let i = 0; i < 3; i++) {
      const res = await request(limited).post('/api/v1/auth/login').send({ username: ADMIN.username, password: 'wrong' });
      expect(res.status).toBe(401);
    }
    const blocked = await request(limited).post('/api/v1/auth/login').send({ username: ADMIN.username, password: 'wrong' });
    expect(blocked.status).toBe(429);
    expect(blocked.body.error).toMatch(/too many/i);
  });

  it('does not count successful logins against the login limit', async () => {
    const { createApp } = await import('../src/app.js');
    const limited = createApp({ rateLimit: { loginMax: 2, apiMax: 1000 } });

    for (let i = 0; i < 5; i++) {
      const res = await request(limited).post('/api/v1/auth/login').send(ADMIN);
      expect(res.status).toBe(200);
    }
  });

  it('caps general API traffic but never throttles the health check', async () => {
    const { createApp } = await import('../src/app.js');
    const limited = createApp({ rateLimit: { apiMax: 3, loginMax: 100 } });

    for (let i = 0; i < 3; i++) {
      expect((await request(limited).get('/api/v1')).status).toBe(200);
    }
    expect((await request(limited).get('/api/v1')).status).toBe(429);
    expect((await request(limited).get('/api/v1/health')).status).toBe(200);
  });
});
