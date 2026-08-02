import { describe, expect, it } from 'vitest';
import {
  createAuthSessionModule,
  MemorySessionStore,
} from '../src/modules/authSession/index.js';

describe('Auth session account revocation', () => {
  it('revokes every session for a locked user without affecting another user', async () => {
    let sequence = 0;
    const sessions = createAuthSessionModule({
      store: new MemorySessionStore(),
      accessTokenSigner: (userId) => `access:${userId}`,
      randomId: () => `session-${++sequence}`,
      randomSecret: () => `secret-${++sequence}`,
      refreshTtlSeconds: 3600,
    });

    const first = await sessions.issue(42);
    const second = await sessions.issue(42);
    const otherUser = await sessions.issue(7);

    await sessions.revokeAllForUser(42);

    await expect(sessions.rotate(first.refreshToken)).rejects.toMatchObject({
      status: 401,
    });
    await expect(sessions.rotate(second.refreshToken)).rejects.toMatchObject({
      status: 401,
    });
    await expect(sessions.rotate(otherUser.refreshToken)).resolves.toMatchObject({
      userId: 7,
    });
  });
});
