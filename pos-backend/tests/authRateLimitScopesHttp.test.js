import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('../src/config/supabase.js', () => ({
  default: { storage: {} },
}));

import app from '../app.js';

describe('Independent auth rate-limit scopes', () => {
  let server;
  let baseUrl;

  beforeAll(() => {
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = 'phase-7-test-secret';
    process.env.AUTH_REGISTER_RATE_LIMIT = '1';
    process.env.AUTH_REGISTER_RATE_WINDOW_SECONDS = '60';
    process.env.AUTH_REFRESH_RATE_LIMIT = '1';
    process.env.AUTH_REFRESH_RATE_WINDOW_SECONDS = '60';
    server = app.listen(0);
    baseUrl = `http://127.0.0.1:${server.address().port}/api/v1/auth`;
  });

  afterAll(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('limits register and refresh independently before expensive work', async () => {
    const invalidRegister = () => fetch(`${baseUrl}/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({}),
    });
    const missingRefreshCookie = () => fetch(`${baseUrl}/refresh`, {
      method: 'POST',
    });

    expect((await invalidRegister()).status).toBe(400);
    expect((await invalidRegister()).status).toBe(429);
    expect((await missingRefreshCookie()).status).toBe(401);
    expect((await missingRefreshCookie()).status).toBe(429);
  });
});
