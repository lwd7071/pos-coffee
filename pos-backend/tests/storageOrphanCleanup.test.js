import { describe, expect, it, vi } from 'vitest';
import { createStorageModule } from '../src/modules/storage/index.js';

const PNG_BYTES = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

describe('Storage Module orphan cleanup', () => {
  it('deletes a newly uploaded object if its public URL cannot be produced', async () => {
    const adapter = {
      upload: vi.fn(async () => {}),
      publicUrl: vi.fn(async () => {
        throw new Error('public URL failed');
      }),
      delete: vi.fn(async () => true),
      pathFromPublicUrl: vi.fn(value => value),
    };
    const storage = createStorageModule({
      adapter,
      randomName: () => 'orphan',
    });

    await expect(
      storage.upload(
        {
          originalname: 'menu.png',
          mimetype: 'image/png',
          size: PNG_BYTES.length,
          buffer: PNG_BYTES,
        },
        'products'
      )
    ).rejects.toThrow('public URL failed');

    expect(adapter.delete).toHaveBeenCalledWith('products/orphan.png');
  });
  it('does not delete a path when the Adapter never confirmed upload ownership', async () => {
    const uploadError = new Error('path already exists');
    const adapter = {
      upload: vi.fn(async () => {
        throw uploadError;
      }),
      publicUrl: vi.fn(),
      delete: vi.fn(async () => true),
      pathFromPublicUrl: vi.fn(value => value),
    };
    const storage = createStorageModule({
      adapter,
      randomName: () => 'collision',
    });

    await expect(
      storage.upload(
        {
          originalname: 'menu.png',
          mimetype: 'image/png',
          size: PNG_BYTES.length,
          buffer: PNG_BYTES,
        },
        'products'
      )
    ).rejects.toBe(uploadError);

    expect(adapter.delete).not.toHaveBeenCalled();
  });
});
