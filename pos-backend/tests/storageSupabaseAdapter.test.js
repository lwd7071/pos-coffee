import { describe, expect, it, vi } from 'vitest';
import {
  createStorageModule,
  SupabaseStorageAdapter,
} from '../src/modules/storage/index.js';

const PNG_BYTES = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

describe('Storage Module Supabase Adapter contract', () => {
  it('satisfies the same upload/public URL/delete Interface', async () => {
    const bucket = {
      upload: vi.fn(async () => ({ error: null })),
      remove: vi.fn(async () => ({ error: null })),
      getPublicUrl: vi.fn(path => ({
        data: {
          publicUrl:
            `https://project.supabase.co/storage/v1/object/public/pos-images/${path}`,
        },
      })),
    };
    const client = {
      storage: {
        from: vi.fn(() => bucket),
      },
    };
    const storage = createStorageModule({
      adapter: new SupabaseStorageAdapter({
        client,
        bucket: 'pos-images',
      }),
      randomName: () => 'generated-image',
    });

    const url = await storage.upload(
      {
        originalname: 'ignored-name.png',
        mimetype: 'image/png',
        size: PNG_BYTES.length,
        buffer: PNG_BYTES,
      },
      'qr-codes'
    );

    expect(url).toBe(
      'https://project.supabase.co/storage/v1/object/public/pos-images/qr-codes/generated-image.png'
    );
    expect(bucket.upload).toHaveBeenCalledWith(
      'qr-codes/generated-image.png',
      PNG_BYTES,
      {
        contentType: 'image/png',
        cacheControl: '3600',
        upsert: false,
      }
    );

    await expect(storage.delete(url)).resolves.toBe(true);
    expect(bucket.remove).toHaveBeenCalledWith([
      'qr-codes/generated-image.png',
    ]);
  });
});
