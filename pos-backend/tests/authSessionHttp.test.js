import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('../src/config/prisma.js', () => ({
  default: {
    user: {
      findFirst: vi.fn(async () => ({
        id: 42,
        name: 'Session User',
        email: 'session@example.com',
        phone: null,
        passwordHash: 'hash',
        status: 'ACTIVE',
        deletedAt: null,
        roles: [{ role: { name: 'USER' } }],
      })),
    },
  },
}));

vi.mock('../src/config/supabase.js', () => ({
  default: { storage: {} },
}));

vi.mock('bcrypt', () => ({
  default: {
    compare: vi.fn(async () => true),
    hash: vi.fn(async () => 'hash'),
  },
}));

import app from '../app.js';

describe('Auth session HTTP contract', () => {
  let server;
  let baseUrl;

  beforeAll(() => {
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = 'phase-7-test-secret';
    process.env.JWT_EXPIRES_IN = '5m';
    server = app.listen(0);
    baseUrl = `http://127.0.0.1:${server.address().port}/api/v1/auth`;
  });

  afterAll(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('returns only the access token in JSON and stores refresh token in an HttpOnly cookie', async () => {
    const response = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'session@example.com',
        password: 'secret123',
      }),
    });
    const body = await response.json();
    const cookie = response.headers.get('set-cookie');

    expect(response.status).toBe(200);
    expect(body.data).toMatchObject({
      user: {
        id: 42,
        email: 'session@example.com',
        roles: ['USER'],
      },
      accessToken: expect.any(String),
    });
    expect(body.data).not.toHaveProperty('refreshToken');
    expect(cookie).toContain('pos_refresh=');
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Strict');
  });
});
