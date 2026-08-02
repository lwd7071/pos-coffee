import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import jwt from 'jsonwebtoken';

vi.mock('../src/config/prisma.js', () => ({
  default: {
    user: {
      findFirst: vi.fn(async () => ({
        id: 1,
        name: 'Storage Admin',
        email: 'admin@example.com',
        phone: null,
        status: 'ACTIVE',
        deletedAt: null,
        roles: [{ role: { name: 'ADMIN' } }],
      })),
    },
    category: {
      findFirst: vi.fn(async () => null),
    },
  },
}));

const PNG_BYTES = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

describe('Storage orphan cleanup through Product HTTP interface', () => {
  let rootDirectory;
  let server;
  let baseUrl;
  let accessToken;

  beforeAll(async () => {
    rootDirectory = await mkdtemp(join(tmpdir(), 'pos-storage-orphan-http-'));
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = 'phase-8-storage-secret';
    process.env.STORAGE_PROVIDER = 'local';
    process.env.LOCAL_STORAGE_ROOT = rootDirectory;
    process.env.LOCAL_STORAGE_PUBLIC_URL = '/uploads';

    const { default: app } = await import('../app.js');
    server = app.listen(0);
    baseUrl = `http://127.0.0.1:${server.address().port}`;
    accessToken = jwt.sign({ userId: 1 }, process.env.JWT_SECRET);
  });

  afterAll(async () => {
    await new Promise(resolve => server.close(resolve));
    await rm(rootDirectory, { recursive: true, force: true });
    delete process.env.STORAGE_PROVIDER;
    delete process.env.LOCAL_STORAGE_ROOT;
    delete process.env.LOCAL_STORAGE_PUBLIC_URL;
  });

  it('removes a new image when Product persistence rejects the request', async () => {
    const body = new FormData();
    body.set('name', 'Orphan candidate');
    body.set('categoryId', '999');
    body.set('price', '10000');
    body.set('status', 'DISCONTINUED');
    body.set(
      'image',
      new Blob([PNG_BYTES], { type: 'image/png' }),
      'menu.png'
    );

    const response = await fetch(`${baseUrl}/api/v1/products`, {
      method: 'POST',
      headers: { authorization: `Bearer ${accessToken}` },
      body,
    });

    expect(response.status).toBe(400);
    await expect(readdir(join(rootDirectory, 'products'))).resolves.toEqual([]);
  });
});
