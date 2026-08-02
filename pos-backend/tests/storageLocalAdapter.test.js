import { afterEach, describe, expect, it } from 'vitest';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  createStorageModule,
  LocalFilesystemStorageAdapter,
} from '../src/modules/storage/index.js';

const PNG_BYTES = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

describe('Storage Module local Adapter', () => {
  let rootDirectory;

  afterEach(async () => {
    if (rootDirectory) {
      await rm(rootDirectory, { recursive: true, force: true });
    }
  });

  it('uploads, exposes a public URL and deletes an image in an isolated directory', async () => {
    rootDirectory = await mkdtemp(join(tmpdir(), 'pos-storage-'));
    const storage = createStorageModule({
      adapter: new LocalFilesystemStorageAdapter({
        rootDirectory,
        publicBaseUrl: '/uploads',
      }),
      randomName: () => 'generated-image',
    });

    const uploaded = await storage.upload(
      {
        originalname: 'menu.png',
        mimetype: 'image/png',
        size: PNG_BYTES.length,
        buffer: PNG_BYTES,
      },
      'products'
    );

    expect(uploaded).toBe('/uploads/products/generated-image.png');

    await expect(
      readFile(join(rootDirectory, 'products', 'generated-image.png'))
    ).resolves.toEqual(PNG_BYTES);

    await expect(storage.delete(uploaded)).resolves.toBe(true);
    await expect(
      readFile(join(rootDirectory, 'products', 'generated-image.png'))
    ).rejects.toMatchObject({ code: 'ENOENT' });
  });
  it('rejects a file whose bytes do not match its declared image MIME type', async () => {
    rootDirectory = await mkdtemp(join(tmpdir(), 'pos-storage-'));
    const storage = createStorageModule({
      adapter: new LocalFilesystemStorageAdapter({ rootDirectory }),
    });

    await expect(
      storage.upload(
        {
          originalname: 'spoofed.png',
          mimetype: 'image/png',
          size: 8,
          buffer: Buffer.from('not-png!'),
        },
        'products'
      )
    ).rejects.toMatchObject({
      status: 400,
      code: 'INVALID_FILE_CONTENT',
    });
  });
  it('rejects traversal in a caller-provided storage folder', async () => {
    rootDirectory = await mkdtemp(join(tmpdir(), 'pos-storage-'));
    const storage = createStorageModule({
      adapter: new LocalFilesystemStorageAdapter({ rootDirectory }),
    });

    await expect(
      storage.upload(
        {
          originalname: 'menu.png',
          mimetype: 'image/png',
          size: PNG_BYTES.length,
          buffer: PNG_BYTES,
        },
        '../outside'
      )
    ).rejects.toMatchObject({
      status: 400,
      code: 'INVALID_STORAGE_PATH',
    });
  });
  it('rejects traversal when deleting a caller-provided path', async () => {
    rootDirectory = await mkdtemp(join(tmpdir(), 'pos-storage-'));
    const storage = createStorageModule({
      adapter: new LocalFilesystemStorageAdapter({ rootDirectory }),
    });

    await expect(storage.delete('../outside.png')).rejects.toMatchObject({
      status: 400,
      code: 'INVALID_STORAGE_PATH',
    });
  });
  it('rejects unsupported MIME types at the Storage Module Interface', async () => {
    rootDirectory = await mkdtemp(join(tmpdir(), 'pos-storage-'));
    const storage = createStorageModule({
      adapter: new LocalFilesystemStorageAdapter({ rootDirectory }),
    });

    await expect(
      storage.upload(
        {
          originalname: 'payload.txt',
          mimetype: 'text/plain',
          size: 5,
          buffer: Buffer.from('hello'),
        },
        'products'
      )
    ).rejects.toMatchObject({ status: 400, code: 'INVALID_FILE_TYPE' });
  });

  it('enforces the configured maximum size using actual buffer bytes', async () => {
    rootDirectory = await mkdtemp(join(tmpdir(), 'pos-storage-'));
    const storage = createStorageModule({
      adapter: new LocalFilesystemStorageAdapter({ rootDirectory }),
      maxFileSize: PNG_BYTES.length - 1,
    });

    await expect(
      storage.upload(
        {
          originalname: 'large.png',
          mimetype: 'image/png',
          size: 1,
          buffer: PNG_BYTES,
        },
        'products'
      )
    ).rejects.toMatchObject({ status: 400, code: 'FILE_TOO_LARGE' });
  });
  it('preserves an absolute backend origin in local public URLs', () => {
    const storage = createStorageModule({
      adapter: new LocalFilesystemStorageAdapter({
        rootDirectory: tmpdir(),
        publicBaseUrl: 'http://localhost:3000/uploads',
      }),
    });

    expect(storage.publicUrl('products/existing.png')).toBe(
      'http://localhost:3000/uploads/products/existing.png'
    );
  });
  it('rejects non-string delete references with a stable storage error', async () => {
    rootDirectory = await mkdtemp(join(tmpdir(), 'pos-storage-'));
    const storage = createStorageModule({
      adapter: new LocalFilesystemStorageAdapter({ rootDirectory }),
    });

    await expect(storage.delete({ path: '../outside.png' })).rejects.toMatchObject({
      status: 400,
      code: 'INVALID_STORAGE_PATH',
    });
  });
});
