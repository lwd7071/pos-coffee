// @vitest-environment jsdom

import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import OrderDetail from './OrderDetail.jsx';

vi.mock('../../hooks/useOrders.js', () => ({
  useOrder: () => ({
    data: {
      id: 1,
      orderCode: 'ORD-1',
      status: 'PENDING',
      orderType: 'ONLINE',
      createdAt: '2026-01-01T00:00:00.000Z',
      subtotal: 1000,
      discountAmount: 0,
      total: 1000,
      orderItems: [],
      orderStatusHistory: [],
      payments: [{ method: 'BANKING', status: 'PENDING', amount: 1000 }],
    },
    isLoading: false,
    error: null,
  }),
  useUpdateOrderStatus: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

vi.mock('../../components/common/PrintReceipt.jsx', () => ({ default: () => null }));

describe('staff order payment method label', () => {
  afterEach(cleanup);

  it('shows BANKING accurately instead of treating every non-CASH method as a wallet', () => {
    render(
      <MemoryRouter initialEntries={['/orders/1']}>
        <Routes><Route path="/orders/:id" element={<OrderDetail />} /></Routes>
      </MemoryRouter>
    );

    expect(screen.getByText(/Chuy.n kho.n ng.n h.ng/i)).toBeTruthy();
    expect(screen.queryByText(/MoMo/i)).toBeNull();
  });
});
