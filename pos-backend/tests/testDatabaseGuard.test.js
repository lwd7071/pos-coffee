import { describe, expect, it } from 'vitest';
import { assertSafeTestDatabase } from '../src/config/testDatabaseGuard.js';

describe('test database safety guard', () => {
  it('rejects integration tests when DATABASE_URL_TEST is missing', () => {
    expect(() =>
      assertSafeTestDatabase({
        databaseUrl: 'postgresql://dev.example/pos',
        testDatabaseUrl: '',
      })
    ).toThrow('DATABASE_URL_TEST');
  });

  it('rejects integration tests when test and development databases are identical', () => {
    expect(() =>
      assertSafeTestDatabase({
        databaseUrl: 'postgresql://localhost/pos',
        testDatabaseUrl: ' postgresql://localhost/pos ',
      })
    ).toThrow('must not match');
  });

  it('returns the isolated test URL when the databases differ', () => {
    expect(
      assertSafeTestDatabase({
        databaseUrl: 'postgresql://localhost/pos',
        testDatabaseUrl: 'postgresql://localhost/pos_test',
      })
    ).toBe('postgresql://localhost/pos_test');
  });
});
