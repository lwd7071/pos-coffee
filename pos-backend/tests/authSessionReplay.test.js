import { describe, expect, it } from 'vitest';
import {
  createAuthSessionModule,
  MemorySessionStore,
} from '../src/modules/authSession/index.js';

describe('Auth session replay defense', () => {
  it('revokes the session when an already-rotated refresh token is replayed', async () => {
    let sequence = 0;
    const sessions = createAuthSessionModule({
      store: new MemorySessionStore(),
      accessTokenSigner: (userId) => `access:${userId}`,
      randomId: () => `session-${++sequence}`,
      randomSecret: () => `secret-${++sequence}`,
      refreshTtlSeconds: 3600,
    });

    const issued = await sessions.issue(42);
    const rotated = await sessions.rotate(issued.refreshToken);

    await expect(sessions.rotate(issued.refreshToken)).rejects.toMatchObject({
      status: 401,
      code: 'REFRESH_TOKEN_REPLAYED',
    });
    await expect(sessions.rotate(rotated.refreshToken)).rejects.toMatchObject({
      status: 401,
      code: 'INVALID_REFRESH_TOKEN',
    });
  });
});
