import 'dotenv/config';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { assertSafeTestDatabase } from '../src/config/testDatabaseGuard.js';

const backendRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..'
);
const testDatabaseUrl = assertSafeTestDatabase({
  databaseUrl: process.env.DATABASE_URL,
  testDatabaseUrl: process.env.DATABASE_URL_TEST,
});
const integrationTests = [
  'tests/sprint10.e2e.test.js',
  'tests/sprint11.e2e.test.js',
  'tests/sprint12.customer.test.js',
];
const vitestEntry = path.join(
  backendRoot,
  'node_modules',
  'vitest',
  'vitest.mjs'
);

const result = spawnSync(
  process.execPath,
  [vitestEntry, 'run', ...integrationTests],
  {
    cwd: backendRoot,
    env: {
      ...process.env,
      NODE_ENV: 'test',
      DATABASE_URL: testDatabaseUrl,
      DIRECT_URL: testDatabaseUrl,
    },
    stdio: 'inherit',
  }
);

if (result.error) {
  throw result.error;
}

process.exit(result.status ?? 1);
