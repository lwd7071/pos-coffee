// @vitest-environment jsdom

import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import axiosClient from '../../api/axiosClient.js';
import OrderSuccessPage from './OrderSuccessPage.jsx';

const originalAdapter = axiosClient.defaults.adapter;

describe('customer banking payment account', () => {
  afterEach(() => {
    axiosClient.defaults.adapter = originalAdapter;
  });

  it('renders the static QR account pinned to the Payment without fetching an active replacement', async () => {
    const requests = [];
    axiosClient.defaults.adapter = async (config) => {
      requests.push({ url: config.url, params: config.params });

      if (config.url === '/orders/123') {
        return {
          data: {
            success: true,
            data: {
              id: 123,
              orderCode: 'ORD-123',
              fulfillmentType: 'TAKEAWAY',
              total: 45000,
              payments: [{ method: 'MOMO', paymentAccount: { type: 'MOMO', accountNumber: '0901234567', accountName: 'POS TEST', qrImageUrl: null } }],
            },
          },
          status: 200,
          statusText: 'OK',
          headers: {},
          config,
        };
      }

      throw new Error('unexpected request');
    };
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/order-success/123']}>
          <Routes>
            <Route
              path="/order-success/:id"
              element={<OrderSuccessPage />}
            />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(await screen.findByText('0901234567')).toBeTruthy();
    expect(screen.getByText('Ví điện tử:')).toBeTruthy();
    expect(screen.getByText('MoMo')).toBeTruthy();
    expect(screen.getByText('Số điện thoại:')).toBeTruthy();
    expect(screen.getByText('Chủ ví:')).toBeTruthy();
    expect(screen.queryByText('Ngân hàng:')).toBeNull();
    expect(screen.queryByText(/VietQR/i)).toBeNull();
    expect(screen.getByText('Tự đến lấy')).toBeTruthy();
    expect(requests).toEqual([{ url: '/orders/123', params: undefined }]);
  });
});
