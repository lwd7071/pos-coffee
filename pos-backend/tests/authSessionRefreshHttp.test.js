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

describe('Auth refresh HTTP rotation', () => {
  let server;
  let baseUrl;

  beforeAll(() => {
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = 'phase-7-test-secret';
    server = app.listen(0);
    baseUrl = `http://127.0.0.1:${server.address().port}/api/v1/auth`;
  });

  afterAll(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('reads refresh token only from cookie and rotates it on every refresh', async () => {
    const loginResponse = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'session@example.com',
        password: 'secret123',
      }),
    });
    const oldCookie = loginResponse.headers.get('set-cookie').split(';')[0];

    const refreshResponse = await fetch(`${baseUrl}/refresh`, {
      method: 'POST',
      headers: { cookie: oldCookie },
    });
    const body = await refreshResponse.json();
    const newCookie = refreshResponse.headers.get('set-cookie').split(';')[0];

    expect(refreshResponse.status).toBe(200);
    expect(body.data).toEqual({ accessToken: expect.any(String) });
    expect(newCookie).not.toBe(oldCookie);

    const replayResponse = await fetch(`${baseUrl}/refresh`, {
      method: 'POST',
      headers: { cookie: oldCookie },
    });
    expect(replayResponse.status).toBe(401);
  });
});
