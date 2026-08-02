// @vitest-environment jsdom

import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import OrderList from './OrderList.jsx';

vi.mock('../../hooks/useOrders.js', () => ({
  useOrders: () => ({ data: [{ id: 1, orderCode: 'C-1', orderType: 'IN_STORE', tableId: null, table: null, status: 'PENDING', total: 1000, createdAt: '2026-01-01T00:00:00.000Z' }], isLoading: false, error: null }),
}));
vi.mock('../../stores/socketStore.js', () => ({ useSocketStore: (selector) => selector({ socket: null }) }));

describe('counter order list projection', () => {
  afterEach(cleanup);
  it('shows the counter label instead of a missing table placeholder', () => {
    const client = new QueryClient();
    render(<QueryClientProvider client={client}><MemoryRouter><OrderList /></MemoryRouter></QueryClientProvider>);
    expect(screen.getAllByText('Mang \u0111i t\u1ea1i qu\u1ea7y').length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByText(/B\u00e0n N\/A|undefined/)).toBeNull();
  });
});
