import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('../src/config/supabase.js', () => ({
  default: { storage: {} },
}));

import app from '../app.js';

describe('Auth cookie CORS contract', () => {
  let server;
  let url;

  beforeAll(() => {
    process.env.NODE_ENV = 'test';
    process.env.CORS_ORIGINS = 'http://localhost:5173';
    server = app.listen(0);
    url = `http://127.0.0.1:${server.address().port}/api/v1/auth/login`;
  });

  afterAll(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('allows configured frontend origins to send credential cookies', async () => {
    const response = await fetch(url, {
      method: 'OPTIONS',
      headers: {
        origin: 'http://localhost:5173',
        'access-control-request-method': 'POST',
      },
    });

    expect(response.status).toBe(204);
    expect(response.headers.get('access-control-allow-origin')).toBe(
      'http://localhost:5173'
    );
    expect(response.headers.get('access-control-allow-credentials')).toBe(
      'true'
    );
  });
});
