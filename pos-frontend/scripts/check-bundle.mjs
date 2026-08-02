import { readdir, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const assetsDirectory = new URL('../dist/assets/', import.meta.url);
const assetsPath = fileURLToPath(assetsDirectory);
const files = (await readdir(assetsDirectory)).filter((file) => file.endsWith('.js'));
const assets = await Promise.all(
  files.map(async (file) => ({
    file,
    bytes: (await stat(join(assetsPath, file))).size,
  })),
);

const entry = assets.find(({ file }) => file.startsWith('index-'));

if (assets.length < 3) {
  throw new Error(`Expected route code splitting, found ${assets.length} JavaScript asset(s).`);
}

if (!entry || entry.bytes > 900_000) {
  throw new Error(`Initial entry must be <= 900000 bytes; received ${entry?.bytes ?? 'missing'}.`);
}

console.log(
  JSON.stringify({
    javascriptAssets: assets.length,
    entryBytes: entry.bytes,
    largestAssets: assets.sort((a, b) => b.bytes - a.bytes).slice(0, 5),
  }),
);
