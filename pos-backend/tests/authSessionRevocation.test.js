import { describe, expect, it } from 'vitest';
import {
  createAuthSessionModule,
  MemorySessionStore,
} from '../src/modules/authSession/index.js';

describe('Auth session revocation', () => {
  it('revokes one refresh session on logout', async () => {
    const sessions = createAuthSessionModule({
      store: new MemorySessionStore(),
      accessTokenSigner: (userId) => `access:${userId}`,
      randomId: () => 'session-logout',
      randomSecret: () => 'secret-logout',
      refreshTtlSeconds: 3600,
    });

    const issued = await sessions.issue(42);
    await sessions.revoke(issued.refreshToken);

    await expect(sessions.rotate(issued.refreshToken)).rejects.toMatchObject({
      status: 401,
      code: 'INVALID_REFRESH_TOKEN',
    });
  });
});
