import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./axiosClient.js', () => ({
  default: {
    get: vi.fn(),
  },
}));

import axiosClient from './axiosClient.js';
import { productApi } from './productApi.js';

describe('productApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads the protected product recipe endpoint', async () => {
    axiosClient.get.mockResolvedValue({ success: true, data: [] });

    await productApi.getProductRecipe(17);

    expect(axiosClient.get).toHaveBeenCalledWith('/products/17/ingredients');
  });
});
