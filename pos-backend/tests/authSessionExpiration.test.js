import { describe, expect, it } from 'vitest';
import {
  createAuthSessionModule,
  MemorySessionStore,
} from '../src/modules/authSession/index.js';

describe('Auth session expiration', () => {
  it('rejects refresh after the session TTL expires', async () => {
    let now = 1_000;
    const sessions = createAuthSessionModule({
      store: new MemorySessionStore({ now: () => now }),
      accessTokenSigner: (userId) => `access:${userId}`,
      randomId: () => 'session-1',
      randomSecret: () => 'secret-1',
      refreshTtlSeconds: 60,
    });

    const issued = await sessions.issue(42);
    now += 60_001;

    await expect(sessions.rotate(issued.refreshToken)).rejects.toMatchObject({
      status: 401,
      code: 'REFRESH_TOKEN_EXPIRED',
    });
  });
});
