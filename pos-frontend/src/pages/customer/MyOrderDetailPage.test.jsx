// @vitest-environment jsdom

import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import axiosClient from '../../api/axiosClient.js';
import MyOrderDetailPage from './MyOrderDetailPage.jsx';

const originalAdapter = axiosClient.defaults.adapter;

describe('customer order detail states', () => {
  afterEach(() => {
    cleanup();
    axiosClient.defaults.adapter = originalAdapter;
  });

  it('shows a request error instead of claiming the order does not exist', async () => {
    axiosClient.defaults.adapter = async config => Promise.reject({
      response: {
        data: { message: 'Chi tiết đơn hàng chưa tải được.' },
        status: 503,
      },
      config,
    });
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/my-orders/31']}>
          <Routes>
            <Route path="/my-orders/:id" element={<MyOrderDetailPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Chi tiết đơn hàng chưa tải được.');
    expect(screen.queryByText('Không tìm thấy đơn hàng')).toBeNull();
  });
  it('labels a pending VNPAY account as a static wallet QR', async () => {
    axiosClient.defaults.adapter = async config => {
      if (config.url === '/orders/31') {
        return { data: { success: true, data: { id: 31, orderCode: 'ORD-31', status: 'PENDING', createdAt: '2026-07-26T00:00:00.000Z', fulfillmentType: 'TAKEAWAY', subtotal: 45000, discountAmount: 0, total: 45000, orderItems: [], payments: [{ method: 'VNPAY', status: 'PENDING', paymentAccount: { type: 'VNPAY', accountName: 'POS TEST', accountNumber: '0912345678', qrImageUrl: null } }] } }, status: 200, statusText: 'OK', headers: {}, config };
      }
      return { data: { success: true, data: { type: 'BANKING', bankName: 'Test Bank', accountNumber: '123456789', accountName: 'POS TEST', qrImageUrl: null } }, status: 200, statusText: 'OK', headers: {}, config };
    };
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(<QueryClientProvider client={queryClient}><MemoryRouter initialEntries={['/my-orders/31']}><Routes><Route path="/my-orders/:id" element={<MyOrderDetailPage />} /></Routes></MemoryRouter></QueryClientProvider>);

    expect(await screen.findByText('0912345678')).toBeTruthy();
    expect(screen.getByText('Ví điện tử:')).toBeTruthy();
    expect(screen.getByText('VNPay')).toBeTruthy();
    expect(screen.getByText('Số điện thoại:')).toBeTruthy();
    expect(screen.getByText('Chủ ví:')).toBeTruthy();
    expect(screen.queryByText('Ngân hàng:')).toBeNull();
    expect(screen.queryByText(/VietQR/i)).toBeNull();
  });

});
