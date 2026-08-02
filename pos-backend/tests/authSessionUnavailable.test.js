import { describe, expect, it } from 'vitest';
import { createAuthSessionModule } from '../src/modules/authSession/index.js';

describe('Auth session storage availability', () => {
  it('fails closed with 503 when the session Adapter is unavailable', async () => {
    const unavailableStore = {
      create: async () => {
        throw new Error('Redis connection refused');
      },
    };
    const sessions = createAuthSessionModule({
      store: unavailableStore,
      accessTokenSigner: (userId) => `access:${userId}`,
      randomId: () => 'session-1',
      randomSecret: () => 'secret-1',
    });

    await expect(sessions.issue(42)).rejects.toMatchObject({
      status: 503,
      code: 'SESSION_STORE_UNAVAILABLE',
    });
  });
});
