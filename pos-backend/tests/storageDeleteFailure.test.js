import { describe, expect, it, vi } from 'vitest';
import { createStorageModule } from '../src/modules/storage/index.js';

describe('Storage Module delete failure semantics', () => {
  it('reports provider cleanup failure without throwing after persistence', async () => {
    const providerError = new Error('storage provider unavailable');
    const logger = { error: vi.fn() };
    const storage = createStorageModule({
      adapter: {
        delete: vi.fn(async () => {
          throw providerError;
        }),
        pathFromPublicUrl: vi.fn(value => value),
      },
      logger,
    });

    await expect(storage.delete('products/old-image.png')).resolves.toBe(false);
    expect(logger.error).toHaveBeenCalledWith(
      'Storage cleanup failed.',
      providerError
    );
  });
});
