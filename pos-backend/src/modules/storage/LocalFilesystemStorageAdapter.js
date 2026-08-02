import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';

export class LocalFilesystemStorageAdapter {
  constructor({ rootDirectory, publicBaseUrl = '/uploads' }) {
    this.rootDirectory = resolve(rootDirectory);
    const normalizedPublicUrl = publicBaseUrl.replace(/\/+$/g, '');
    this.publicBaseUrl = /^https?:\/\//i.test(normalizedPublicUrl)
      ? normalizedPublicUrl
      : `/${normalizedPublicUrl.replace(/^\/+/, '')}`;
  }

  resolvePath(storagePath) {
    const absolutePath = resolve(this.rootDirectory, storagePath);
    if (
      absolutePath !== this.rootDirectory &&
      !absolutePath.startsWith(`${this.rootDirectory}${sep}`)
    ) {
      throw new Error('Storage path escapes the configured root directory.');
    }
    return absolutePath;
  }

  async upload(storagePath, file) {
    const absolutePath = this.resolvePath(storagePath);
    await mkdir(dirname(absolutePath), { recursive: true });
    await writeFile(absolutePath, file.buffer, { flag: 'wx' });
  }

  async delete(storagePath) {
    try {
      await unlink(this.resolvePath(storagePath));
      return true;
    } catch (error) {
      if (error.code === 'ENOENT') return false;
      throw error;
    }
  }

  publicUrl(storagePath) {
    return `${this.publicBaseUrl}/${storagePath.replaceAll('\\', '/')}`;
  }

  pathFromPublicUrl(value) {
    const prefix = `${this.publicBaseUrl}/`;
    return value.startsWith(prefix) ? value.slice(prefix.length) : value;
  }
}
