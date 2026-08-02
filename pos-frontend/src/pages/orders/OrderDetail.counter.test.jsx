// @vitest-environment jsdom

import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import OrderDetail from './OrderDetail.jsx';

vi.mock('../../hooks/useOrders.js', () => ({
  useOrder: () => ({ data: { id: 1, orderCode: 'C-1', status: 'PENDING', orderType: 'IN_STORE', tableId: null, table: null, staffId: 99, createdAt: '2026-01-01T00:00:00.000Z', subtotal: 1000, discountAmount: 0, total: 1000, orderItems: [], orderStatusHistory: [], payments: [{ method: 'CASH', status: 'COMPLETED', amount: 1000 }] }, isLoading: false, error: null }),
  useUpdateOrderStatus: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));
vi.mock('../../components/common/PrintReceipt.jsx', () => ({ default: () => null }));

describe('counter order detail projection', () => {
  afterEach(cleanup);
  it('shows the counter label for location and service type', () => {
    render(<MemoryRouter initialEntries={['/orders/1']}><Routes><Route path="/orders/:id" element={<OrderDetail />} /></Routes></MemoryRouter>);
    expect(screen.getAllByText('Mang \u0111i t\u1ea1i qu\u1ea7y').length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByText(/B\u00e0n N\/A|undefined/)).toBeNull();
  });
});
