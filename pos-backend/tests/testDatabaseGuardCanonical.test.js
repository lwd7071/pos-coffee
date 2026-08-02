import { describe, expect, it } from 'vitest';
import { assertSafeTestDatabase } from '../src/config/testDatabaseGuard.js';

describe('test database canonical target guard', () => {
  it('rejects URLs that resolve to the same database with different options', () => {
    expect(() =>
      assertSafeTestDatabase({
        databaseUrl:
          'postgresql://dev:secret@localhost:5432/pos?schema=public',
        testDatabaseUrl:
          'postgresql://tester:other@localhost:5432/pos?connection_limit=1',
      })
    ).toThrow('must not target the same database');
  });
});
