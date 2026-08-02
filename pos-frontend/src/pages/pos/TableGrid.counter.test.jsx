// @vitest-environment jsdom

import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import TableGrid from './TableGrid.jsx';

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  setTable: vi.fn(),
  updateStatus: vi.fn(),
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return { ...actual, useNavigate: () => mocks.navigate };
});

vi.mock('../../hooks/useTables.js', () => ({
  useTables: () => ({ data: [], isLoading: false, error: null }),
  useUpdateTableStatus: () => ({ mutateAsync: mocks.updateStatus, isPending: false }),
}));

vi.mock('../../stores/cartStore.js', () => ({
  useCartStore: selector => selector({ setTable: mocks.setTable }),
}));

vi.mock('../../stores/socketStore.js', () => ({
  useSocketStore: selector => selector({ socket: null }),
}));

describe('counter order entry point', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('opens the isolated counter cart without changing any table status', async () => {
    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <TableGrid />
      </QueryClientProvider>
    );

    await userEvent.click(screen.getByRole('button', { name: 'T\u1ea1o \u0111\u01a1n mang \u0111i t\u1ea1i qu\u1ea7y' }));

    expect(mocks.setTable).toHaveBeenCalledWith('counter');
    expect(mocks.navigate).toHaveBeenCalledWith('/pos/order/counter');
    expect(mocks.updateStatus).not.toHaveBeenCalled();
  });
});
