// @vitest-environment jsdom

import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import axiosClient from '../../api/axiosClient.js';
import OrderSuccessPage from './OrderSuccessPage.jsx';

const originalAdapter = axiosClient.defaults.adapter;

describe('customer banking payment account fallback', () => {
  afterEach(() => {
    axiosClient.defaults.adapter = originalAdapter;
  });

  it('keeps the success screen usable when no active BANKING account exists', async () => {
    axiosClient.defaults.adapter = async (config) => ({
      data:
        config.url === '/orders/124'
          ? {
              success: true,
              data: {
                id: 124,
                orderCode: 'ORD-124',
                total: 50000,
                payments: [{ method: 'BANKING' }],
              },
            }
          : { success: true, data: null },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    });
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/order-success/124']}>
          <Routes>
            <Route
              path="/order-success/:id"
              element={<OrderSuccessPage />}
            />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(await screen.findByText('ORD-124')).toBeTruthy();
    expect(screen.queryByText('123456789')).toBeNull();
    expect(screen.getByText('Th\u00f4ng tin t\u00e0i kho\u1ea3n nh\u1eadn ti\u1ec1n kh\u00f4ng c\u00f2n kh\u1ea3 d\u1ee5ng')).toBeTruthy();
  });
});
