import { afterEach, describe, expect, it } from 'vitest';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createConfiguredStorageModule } from '../src/modules/storage/runtime.js';

const PNG_BYTES = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

describe('Storage runtime configuration', () => {
  let rootDirectory;

  afterEach(async () => {
    if (rootDirectory) {
      await rm(rootDirectory, { recursive: true, force: true });
    }
  });

  it('selects the local Adapter with STORAGE_PROVIDER=local', async () => {
    rootDirectory = await mkdtemp(join(tmpdir(), 'pos-storage-runtime-'));
    const storage = createConfiguredStorageModule({
      env: {
        STORAGE_PROVIDER: 'local',
        LOCAL_STORAGE_ROOT: rootDirectory,
        LOCAL_STORAGE_PUBLIC_URL: '/media',
      },
      randomName: () => 'runtime-image',
    });

    const url = await storage.upload(
      {
        originalname: 'menu.png',
        mimetype: 'image/png',
        size: PNG_BYTES.length,
        buffer: PNG_BYTES,
      },
      'products'
    );

    expect(url).toBe('/media/products/runtime-image.png');
    await expect(
      readFile(join(rootDirectory, 'products', 'runtime-image.png'))
    ).resolves.toEqual(PNG_BYTES);
  });
});
