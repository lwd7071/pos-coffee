import { describe, expect, it } from 'vitest';
import {
  createAuthSessionModule,
  MemorySessionStore,
} from '../src/modules/authSession/index.js';

describe('Auth session rate limits', () => {
  it('enforces an isolated fixed window for each traffic scope', async () => {
    const sessions = createAuthSessionModule({
      store: new MemorySessionStore(),
      accessTokenSigner: (userId) => `access:${userId}`,
    });

    await expect(
      sessions.consumeRateLimit('login', 'ip:127.0.0.1', {
        limit: 2,
        windowSeconds: 60,
      })
    ).resolves.toMatchObject({ remaining: 1 });
    await expect(
      sessions.consumeRateLimit('login', 'ip:127.0.0.1', {
        limit: 2,
        windowSeconds: 60,
      })
    ).resolves.toMatchObject({ remaining: 0 });
    await expect(
      sessions.consumeRateLimit('login', 'ip:127.0.0.1', {
        limit: 2,
        windowSeconds: 60,
      })
    ).rejects.toMatchObject({
      status: 429,
      code: 'RATE_LIMITED',
    });

    await expect(
      sessions.consumeRateLimit('refresh', 'ip:127.0.0.1', {
        limit: 1,
        windowSeconds: 60,
      })
    ).resolves.toMatchObject({ remaining: 0 });
  });
});
