// @vitest-environment jsdom

import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import axiosClient from '../../api/axiosClient.js';
import MyOrdersPage from './MyOrdersPage.jsx';

const originalAdapter = axiosClient.defaults.adapter;

describe('customer order history states', () => {
  afterEach(() => {
    cleanup();
    axiosClient.defaults.adapter = originalAdapter;
  });

  it('distinguishes a request failure from an empty history and supports retry', async () => {
    let attempts = 0;
    axiosClient.defaults.adapter = async config => {
      attempts += 1;
      if (attempts === 1) {
        return Promise.reject({
          response: {
            data: { message: 'Lịch sử đơn hàng chưa tải được.' },
            status: 503,
          },
          config,
        });
      }
      return {
        data: {
          success: true,
          data: [{
            id: 21,
            orderCode: 'ORD-021',
            status: 'PENDING',
            fulfillmentType: 'TAKEAWAY',
            total: 30000,
            createdAt: '2026-07-25T12:00:00.000Z',
            orderItems: [],
          }],
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <MyOrdersPage />
        </MemoryRouter>
      </QueryClientProvider>
    );

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Lịch sử đơn hàng chưa tải được.');
    await userEvent.click(
      screen.getByRole('button', { name: 'Thử tải lại' })
    );

    expect(await screen.findByText('#ORD-021')).toBeTruthy();
  });

  it('opens an order from the keyboard', async () => {
    axiosClient.defaults.adapter = async config => ({
      data: {
        success: true,
        data: [{
          id: 22,
          orderCode: 'ORD-022',
          status: 'PROCESSING',
          fulfillmentType: 'DELIVERY',
          total: 45000,
          createdAt: '2026-07-25T12:00:00.000Z',
          orderItems: [],
        }],
      },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    });
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const user = userEvent.setup();

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/my-orders']}>
          <Routes>
            <Route path="/my-orders" element={<MyOrdersPage />} />
            <Route path="/my-orders/:id" element={<div>Order detail destination</div>} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );

    const order = await screen.findByRole('button', { name: /ORD-022/ });
    order.focus();
    await user.keyboard('{Enter}');

    expect(await screen.findByText('Order detail destination')).toBeTruthy();
  });
  it('shows a review action only for an unreviewed COMPLETED order and a rating badge otherwise', async () => {
    axiosClient.defaults.adapter = async config => ({
      data: {
        success: true,
        data: [
          {
            id: 31,
            orderCode: 'ORD-031',
            status: 'COMPLETED',
            fulfillmentType: 'TAKEAWAY',
            total: 50000,
            createdAt: '2026-08-02T03:00:00.000Z',
            orderItems: [],
            review: null,
          },
          {
            id: 32,
            orderCode: 'ORD-032',
            status: 'COMPLETED',
            fulfillmentType: 'DELIVERY',
            total: 65000,
            createdAt: '2026-08-02T04:00:00.000Z',
            orderItems: [],
            review: {
              id: 5,
              rating: 'SATISFIED',
              comment: 'Ngon',
              createdAt: '2026-08-02T05:00:00.000Z',
            },
          },
        ],
      },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    });
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const user = userEvent.setup();

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/my-orders']}>
          <MyOrdersPage />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(await screen.findByText('Đã đánh giá · Hài lòng')).toBeTruthy();
    const reviewButton = screen.getByRole('button', { name: 'Đánh giá' });
    await user.click(reviewButton);

    expect(await screen.findByRole('dialog')).toBeTruthy();
    expect(screen.getByText('Đánh giá đơn #ORD-031')).toBeTruthy();
  });
});