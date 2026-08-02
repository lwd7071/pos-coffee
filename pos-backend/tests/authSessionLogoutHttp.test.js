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

describe('Auth logout HTTP revocation', () => {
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

  it('revokes the refresh session and clears its cookie', async () => {
    const loginResponse = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'session@example.com',
        password: 'secret123',
      }),
    });
    const cookie = loginResponse.headers.get('set-cookie').split(';')[0];

    const logoutResponse = await fetch(`${baseUrl}/logout`, {
      method: 'POST',
      headers: { cookie },
    });
    const clearedCookie = logoutResponse.headers.get('set-cookie');

    expect(logoutResponse.status).toBe(200);
    expect(clearedCookie).toContain('pos_refresh=');
    expect(clearedCookie).toMatch(/Max-Age=0|Expires=Thu, 01 Jan 1970/);

    const refreshResponse = await fetch(`${baseUrl}/refresh`, {
      method: 'POST',
      headers: { cookie },
    });
    expect(refreshResponse.status).toBe(401);
  });
});
