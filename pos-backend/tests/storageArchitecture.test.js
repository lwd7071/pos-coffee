import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

describe('Storage Module architecture', () => {
  it('keeps provider knowledge out of upload middleware and business callers', () => {
    const callerFiles = [
      'src/middlewares/uploadMiddleware.js',
      'src/controllers/productController.js',
      'src/controllers/paymentAccountController.js',
      'src/services/productService.js',
      'src/services/paymentAccountService.js',
    ];

    for (const relativePath of callerFiles) {
      const source = readFileSync(join(process.cwd(), relativePath), 'utf8');
      expect(source, relativePath).not.toMatch(/Supabase|supabase/i);
    }
  });
});
