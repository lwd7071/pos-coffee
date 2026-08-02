import { describe, expect, it, vi } from 'vitest';
import { RedisSessionStore } from '../src/modules/authSession/RedisSessionStore.js';

const createFakeClient = () => {
  const commands = [];
  const transaction = {
    set: vi.fn((...args) => {
      commands.push(['set', ...args]);
      return transaction;
    }),
    sAdd: vi.fn((...args) => {
      commands.push(['sAdd', ...args]);
      return transaction;
    }),
    expire: vi.fn((...args) => {
      commands.push(['expire', ...args]);
      return transaction;
    }),
    del: vi.fn((...args) => {
      commands.push(['del', ...args]);
      return transaction;
    }),
    sRem: vi.fn((...args) => {
      commands.push(['sRem', ...args]);
      return transaction;
    }),
    exec: vi.fn(async () => []),
  };
  return {
    commands,
    isOpen: true,
    on: vi.fn(),
    connect: vi.fn(),
    multi: vi.fn(() => transaction),
    eval: vi.fn(),
    get: vi.fn(),
    sMembers: vi.fn(async () => []),
  };
};

describe('Redis session Adapter contract', () => {
  it('stores session hash with TTL and maps atomic rotation outcomes', async () => {
    const client = createFakeClient();
    const store = new RedisSessionStore({
      client,
      keyPrefix: 'test:auth:',
    });

    await store.create(
      'session-1',
      { userId: 42, tokenHash: 'old-hash' },
      3600
    );
    client.eval
      .mockResolvedValueOnce('42')
      .mockResolvedValueOnce(-1)
      .mockResolvedValueOnce(0);

    await expect(
      store.rotate('session-1', 'old-hash', { tokenHash: 'new-hash' }, 3600)
    ).resolves.toEqual({ status: 'rotated', userId: 42 });
    await expect(
      store.rotate('session-1', 'old-hash', { tokenHash: 'next-hash' }, 3600)
    ).resolves.toEqual({ status: 'mismatch' });
    await expect(
      store.rotate('missing', 'old-hash', { tokenHash: 'next-hash' }, 3600)
    ).resolves.toEqual({ status: 'missing' });

    expect(client.commands).toContainEqual([
      'set',
      'test:auth:session:session-1',
      JSON.stringify({ userId: 42, tokenHash: 'old-hash' }),
      { EX: 3600 },
    ]);
    expect(client.eval).toHaveBeenCalledWith(
      expect.stringContaining("redis.call('SET'"),
      expect.objectContaining({
        keys: ['test:auth:session:session-1'],
        arguments: [
          'old-hash',
          'new-hash',
          '3600',
          'test:auth:user:',
          'session-1',
        ],
      })
    );
    const rotateScript = client.eval.mock.calls[0][0];
    expect(rotateScript).toContain("redis.call('SADD'");
    expect(rotateScript).toContain("redis.call('EXPIRE'");
  });
});
