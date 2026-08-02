// @vitest-environment jsdom

import React from 'react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ProductForm from './ProductForm.jsx';

const mocks = vi.hoisted(() => ({
  updateProduct: vi.fn(),
  retryRecipe: vi.fn(),
  recipeHook: vi.fn(),
  productQuery: {
    data: {
      id: 17,
      name: 'Cà phê sữa',
      categoryId: 3,
      price: 35000,
      description: 'Public product without recipe',
      status: 'ACTIVE',
    },
    isLoading: false,
  },
  recipeQuery: {
    data: [{ ingredientId: 4, quantityUsed: 25 }],
    isLoading: false,
    isError: false,
  },
  categoriesQuery: {
    data: [{ id: 3, name: 'Cà phê' }],
  },
  ingredientsQuery: {
    data: [{ id: 4, name: 'Arabica', unit: 'g', costPerUnit: 2 }],
  },
}));

vi.mock('../../hooks/useProducts.js', () => ({
  useProduct: () => mocks.productQuery,
  useProductRecipe: (...args) => {
    mocks.recipeHook(...args);
    return { ...mocks.recipeQuery, refetch: mocks.retryRecipe };
  },
  useCreateProduct: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUpdateProduct: () => ({ mutateAsync: mocks.updateProduct, isPending: false }),
}));

vi.mock('../../hooks/useCategories.js', () => ({
  useCategories: () => mocks.categoriesQuery,
}));

vi.mock('../../hooks/useIngredients.js', () => ({
  useIngredients: () => mocks.ingredientsQuery,
}));

const renderEditForm = () => render(
  <MemoryRouter initialEntries={['/products/edit/17']}>
    <Routes>
      <Route path="/products/edit/:id" element={<ProductForm />} />
    </Routes>
  </MemoryRouter>,
);

const renderCreateForm = () => render(
  <MemoryRouter initialEntries={['/products/new']}>
    <Routes>
      <Route path="/products/new" element={<ProductForm />} />
    </Routes>
  </MemoryRouter>,
);

describe('ProductForm recipe loading', () => {
  beforeEach(() => {
    mocks.recipeQuery.data = [{ ingredientId: 4, quantityUsed: 25 }];
    mocks.recipeQuery.isLoading = false;
    mocks.recipeQuery.isError = false;
    mocks.updateProduct.mockResolvedValue({ success: true });
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('prefills the protected recipe when the public product has no recipe fields', () => {
    renderEditForm();

    expect(screen.getByRole('option', { name: /Arabica/ }).selected).toBe(true);
    expect(screen.getByDisplayValue('25')).toBeTruthy();
  });

  it('waits for the recipe even when the public product has already loaded', () => {
    mocks.recipeQuery.isLoading = true;
    const { rerender } = renderEditForm();

    expect(screen.getByText('Đang tải thông tin sản phẩm...')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Cập nhật sản phẩm' })).toBeNull();

    mocks.recipeQuery.isLoading = false;
    rerender(
      <MemoryRouter initialEntries={['/products/edit/17']}>
        <Routes>
          <Route path="/products/edit/:id" element={<ProductForm />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByDisplayValue('25')).toBeTruthy();
  });

  it('renders an empty recipe as an intentional empty state', () => {
    mocks.recipeQuery.data = [];

    renderEditForm();

    expect(screen.getByText(/Chưa chọn nguyên liệu trừ kho nào/)).toBeTruthy();
    expect(screen.queryByText('Đang tải thông tin sản phẩm...')).toBeNull();
  });

  it('blocks editing and offers retry when the recipe request fails', async () => {
    mocks.recipeQuery.data = undefined;
    mocks.recipeQuery.isError = true;

    renderEditForm();

    expect(screen.getByText('Không thể tải công thức nguyên liệu của sản phẩm.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Cập nhật sản phẩm' })).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(mocks.retryRecipe).toHaveBeenCalledTimes(1);
  });

  it('preserves the loaded recipe when only product information is edited', async () => {
    const user = userEvent.setup();
    renderEditForm();

    const nameInput = screen.getByLabelText(/Tên sản phẩm/);
    await user.clear(nameInput);
    await user.type(nameInput, 'Cà phê sữa mới');
    await user.click(screen.getByRole('button', { name: 'Cập nhật sản phẩm' }));

    await waitFor(() => expect(mocks.updateProduct).toHaveBeenCalledTimes(1));
    const [{ id, formData }] = mocks.updateProduct.mock.calls[0];

    expect(id).toBe('17');
    expect(JSON.parse(formData.get('ingredients'))).toEqual([
      { ingredientId: 4, quantityUsed: 25 },
    ]);
  });

  it('keeps create mode empty and disables the recipe query', () => {
    renderCreateForm();

    expect(screen.getByRole('heading', { name: 'Thêm sản phẩm mới' })).toBeTruthy();
    expect(screen.getByText(/Chưa chọn nguyên liệu trừ kho nào/)).toBeTruthy();
    expect(screen.queryByDisplayValue('25')).toBeNull();
    expect(mocks.recipeHook).toHaveBeenCalledWith(undefined, false);
  });
});
