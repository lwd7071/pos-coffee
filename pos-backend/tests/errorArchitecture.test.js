import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

describe('Operational error architecture', () => {
  it('uses the shared error module in services, domain and upload code', () => {
    const testDirectory = dirname(fileURLToPath(import.meta.url));
    const sourceDirectory = join(testDirectory, '..', 'src');
    const serviceFiles = readdirSync(join(sourceDirectory, 'services'))
      .filter((file) => file.endsWith('.js'))
      .map((file) => join(sourceDirectory, 'services', file));
    const checkedFiles = [
      ...serviceFiles,
      join(sourceDirectory, 'domain', 'orderFulfillment.js'),
      join(sourceDirectory, 'middlewares', 'uploadMiddleware.js'),
    ];

    for (const file of checkedFiles) {
      const source = readFileSync(file, 'utf8');
      expect(source, file).not.toMatch(/throw\s*\{/);
      expect(source, file).not.toContain('Object.assign(new Error');
    }
  });
});
