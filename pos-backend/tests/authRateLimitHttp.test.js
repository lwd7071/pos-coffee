import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('../src/config/prisma.js', () => ({
  default: {
    user: {
      findFirst: vi.fn(async () => ({
        id: 5151,
        name: 'Rate User',
        email: 'rate@example.com',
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

describe('Auth endpoint rate limits', () => {
  let server;
  let loginUrl;

  beforeAll(() => {
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = 'phase-7-test-secret';
    process.env.AUTH_LOGIN_RATE_LIMIT = '2';
    process.env.AUTH_LOGIN_RATE_WINDOW_SECONDS = '60';
    server = app.listen(0);
    loginUrl = `http://127.0.0.1:${server.address().port}/api/v1/auth/login`;
  });

  afterAll(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('limits login independently from the other auth scopes', async () => {
    const login = () => fetch(loginUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'rate@example.com',
        password: 'secret123',
      }),
    });

    expect((await login()).status).toBe(200);
    expect((await login()).status).toBe(200);
    const limited = await login();

    expect(limited.status).toBe(429);
    expect(limited.headers.get('retry-after')).toBeTruthy();
  });
});
