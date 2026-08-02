import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

describe('Local storage public delivery', () => {
  let rootDirectory;
  let server;
  let baseUrl;

  beforeAll(async () => {
    rootDirectory = await mkdtemp(join(tmpdir(), 'pos-storage-http-'));
    await mkdir(join(rootDirectory, 'products'));
    await writeFile(
      join(rootDirectory, 'products', 'menu.png'),
      Buffer.from('public-image')
    );
    process.env.STORAGE_PROVIDER = 'local';
    process.env.LOCAL_STORAGE_ROOT = rootDirectory;
    process.env.LOCAL_STORAGE_PUBLIC_URL = '/uploads';

    const { default: app } = await import('../app.js');
    server = app.listen(0);
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  afterAll(async () => {
    await new Promise(resolve => server.close(resolve));
    await rm(rootDirectory, { recursive: true, force: true });
    delete process.env.STORAGE_PROVIDER;
    delete process.env.LOCAL_STORAGE_ROOT;
    delete process.env.LOCAL_STORAGE_PUBLIC_URL;
  });

  it('serves an uploaded local object from its public URL', async () => {
    const response = await fetch(`${baseUrl}/uploads/products/menu.png`);

    expect(response.status).toBe(200);
    expect(await response.text()).toBe('public-image');
  });
});
