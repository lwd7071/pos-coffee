import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

const sourceRoot = resolve(process.cwd(), 'src');

describe('response module boundary', () => {
  it('prevents controllers and middlewares from formatting JSON directly', () => {
    const folders = ['controllers', 'middlewares'];
    const violations = [];

    for (const folder of folders) {
      const directory = resolve(sourceRoot, folder);
      for (const filename of readdirSync(directory)) {
        if (!filename.endsWith('.js')) continue;
        const source = readFileSync(resolve(directory, filename), 'utf8');
        if (/res(?:\.status\([^)]*\))?\.json\(/.test(source)) {
          violations.push(`${folder}/${filename}`);
        }
      }
    }

    expect(violations).toEqual([]);
  });
});
