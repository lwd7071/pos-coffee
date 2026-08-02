import { describe, expect, it } from 'vitest';
import {
  createAuthSessionModule,
  MemorySessionStore,
} from '../src/modules/authSession/index.js';

describe('Auth session Module', () => {
  it('issues an opaque refresh token and rotates it through the public Interface', async () => {
    let sequence = 0;
    const sessions = createAuthSessionModule({
      store: new MemorySessionStore(),
      accessTokenSigner: (userId) => `access:${userId}:${++sequence}`,
      randomId: () => `session-${++sequence}`,
      randomSecret: () => `secret-${++sequence}`,
      refreshTtlSeconds: 3600,
    });

    const issued = await sessions.issue(42);
    const rotated = await sessions.rotate(issued.refreshToken);

    expect(issued).toMatchObject({
      accessToken: 'access:42:3',
      refreshToken: 'session-1.secret-2',
    });
    expect(issued.refreshToken.split('.')).toHaveLength(2);
    expect(rotated).toMatchObject({
      userId: 42,
      accessToken: 'access:42:5',
      refreshToken: 'session-1.secret-4',
    });
    expect(rotated.refreshToken).not.toBe(issued.refreshToken);
  });
});
