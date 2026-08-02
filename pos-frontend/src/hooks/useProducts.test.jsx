// @vitest-environment jsdom

import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../api/productApi.js', () => ({
  productApi: {
    getProductRecipe: vi.fn(),
  },
}));

import { productApi } from '../api/productApi.js';
import { useProductRecipe } from './useProducts.js';

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return ({ children }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

describe('useProductRecipe', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('unwraps the protected recipe response into an array', async () => {
    const recipe = [{ ingredientId: 4, quantityUsed: 2 }];
    productApi.getProductRecipe.mockResolvedValue({
      success: true,
      data: recipe,
    });

    const { result } = renderHook(
      () => useProductRecipe(17, true),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(productApi.getProductRecipe).toHaveBeenCalledWith(17);
    expect(result.current.data).toEqual(recipe);
  });

  it('does not request a recipe outside product edit mode', () => {
    const { result } = renderHook(
      () => ({
        createMode: useProductRecipe(undefined, false),
        disabledEdit: useProductRecipe(17, false),
      }),
      { wrapper: createWrapper() },
    );

    expect(result.current.createMode.fetchStatus).toBe('idle');
    expect(result.current.disabledEdit.fetchStatus).toBe('idle');
    expect(productApi.getProductRecipe).not.toHaveBeenCalled();
  });
});
