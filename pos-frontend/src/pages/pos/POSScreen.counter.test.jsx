// @vitest-environment jsdom

import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import POSScreen from './POSScreen.jsx';
import { useCartStore } from '../../stores/cartStore.js';

vi.mock('../../hooks/useCategories.js', () => ({
  useCategories: () => ({ data: [], isLoading: false }),
}));

vi.mock('../../hooks/useProducts.js', () => ({
  useProducts: () => ({ data: [], isLoading: false }),
}));

describe('POS counter order context', () => {
  beforeEach(() => {
    useCartStore.setState({ activeTableId: null, carts: {} });
  });

  afterEach(cleanup);

  it('opens an isolated no-table counter cart with explicit copy', async () => {
    render(
      <MemoryRouter initialEntries={['/pos/order/counter']}>
        <Routes>
          <Route path="/pos/order/:tableId" element={<POSScreen />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { name: 'G\u1ecdi m\u00f3n \u2014 \u0110\u01a1n mang \u0111i t\u1ea1i qu\u1ea7y' })).toBeTruthy();
    expect(screen.getByText('\u0110\u01a1n kh\u00f4ng g\u00e1n b\u00e0n')).toBeTruthy();
    await waitFor(() => expect(useCartStore.getState().activeTableId).toBe('counter'));
  });
  it('keeps a positive numeric route as a real table id', async () => {
    render(
      <MemoryRouter initialEntries={['/pos/order/12']}>
        <Routes>
          <Route path="/pos/order/:tableId" element={<POSScreen />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { name: 'G\u1ecdi m\u00f3n \u2014 B\u00e0n 12' })).toBeTruthy();
    await waitFor(() => expect(useCartStore.getState().activeTableId).toBe(12));
  });

  it('redirects an invalid route without creating a cart', async () => {
    render(
      <MemoryRouter initialEntries={['/pos/order/not-a-table']}>
        <Routes>
          <Route path="/pos/order/:tableId" element={<POSScreen />} />
          <Route path="/pos/tables" element={<div>Table map</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText('Table map')).toBeTruthy();
    expect(useCartStore.getState()).toMatchObject({ activeTableId: null, carts: {} });
  });

});
