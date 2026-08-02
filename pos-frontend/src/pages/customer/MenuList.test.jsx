// @vitest-environment jsdom

import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import axiosClient from '../../api/axiosClient.js';
import MenuList from './MenuList.jsx';

const originalAdapter = axiosClient.defaults.adapter;

describe('customer menu states', () => {
  afterEach(() => {
    cleanup();
    axiosClient.defaults.adapter = originalAdapter;
  });

  it('announces a product loading failure and lets the customer retry', async () => {
    let productAttempts = 0;
    axiosClient.defaults.adapter = async config => {
      if (config.url === '/products') {
        productAttempts += 1;
        if (productAttempts === 1) {
          return Promise.reject({
            response: {
              data: { message: 'Thực đơn tạm thời chưa tải được.' },
              status: 503,
            },
            config,
          });
        }
        return {
          data: {
            success: true,
            data: [{
              id: 11,
              name: 'Espresso',
              price: 30000,
              status: 'AVAILABLE',
            }],
          },
          status: 200,
          statusText: 'OK',
          headers: {},
          config,
        };
      }

      return {
        data: { success: true, data: [] },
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
          <MenuList />
        </MemoryRouter>
      </QueryClientProvider>
    );

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Thực đơn tạm thời chưa tải được.');
    await userEvent.click(
      screen.getByRole('button', { name: 'Thử tải lại' })
    );

    expect(await screen.findByText('Espresso')).toBeTruthy();
  });

  it('opens product details from the keyboard', async () => {
    axiosClient.defaults.adapter = async config => ({
      data: {
        success: true,
        data: config.url === '/products'
          ? [{
              id: 12,
              name: 'Latte',
              price: 42000,
              status: 'AVAILABLE',
              description: 'Milk coffee',
            }]
          : [],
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
        <MemoryRouter>
          <MenuList />
        </MemoryRouter>
      </QueryClientProvider>
    );

    const productCard = await screen.findByRole('button', {
      name: 'Xem chi tiết Latte',
    });
    productCard.focus();
    await user.keyboard('{Enter}');

    expect(await screen.findByRole('dialog')).toBeTruthy();
  });});
