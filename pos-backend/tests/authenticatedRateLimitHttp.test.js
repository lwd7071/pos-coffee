import jwt from 'jsonwebtoken';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('../src/config/prisma.js', () => ({
  default: {
    user: {
      findFirst: vi.fn(async () => ({
        id: 6161,
        name: 'Authenticated User',
        email: 'authenticated@example.com',
        phone: null,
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

import app from '../app.js';

describe('Authenticated traffic rate limit', () => {
  let server;
  let meUrl;
  let token;

  beforeAll(() => {
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = 'phase-7-test-secret';
    process.env.AUTH_AUTHENTICATED_RATE_LIMIT = '1';
    process.env.AUTH_AUTHENTICATED_RATE_WINDOW_SECONDS = '60';
    token = jwt.sign({ userId: 6161 }, process.env.JWT_SECRET);
    server = app.listen(0);
    meUrl = `http://127.0.0.1:${server.address().port}/api/v1/auth/me`;
  });

  afterAll(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('limits authenticated traffic by verified user identity', async () => {
    const request = () => fetch(meUrl, {
      headers: { authorization: `Bearer ${token}` },
    });

    expect((await request()).status).toBe(200);
    const limited = await request();

    expect(limited.status).toBe(429);
    expect(limited.headers.get('retry-after')).toBeTruthy();
  });
});
