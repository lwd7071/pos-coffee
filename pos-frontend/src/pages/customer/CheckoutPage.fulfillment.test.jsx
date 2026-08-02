// @vitest-environment jsdom

import React from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import axiosClient from '../../api/axiosClient.js';
import { useAuthStore } from '../../stores/authStore.js';
import { useCustomerCartStore } from '../../stores/customerCartStore.js';
import CheckoutPage from './CheckoutPage.jsx';

const originalAdapter = axiosClient.defaults.adapter;

describe('customer checkout fulfillment contract', () => {
  beforeEach(() => {
    useAuthStore.setState({
      user: { id: 7, name: 'Customer', roles: ['USER'] },
      token: 'test-token',
    });
    useCustomerCartStore.setState({
      items: [
        {
          productId: 11,
          name: 'Espresso',
          price: 30000,
          quantity: 1,
          notes: '',
        },
      ],
      deliveryType: 'TAKEAWAY',
      selectedAddressId: null,
      couponCode: null,
      discountAmount: 0,
      paymentMethod: 'CASH',
    });
  });

  afterEach(() => {
    axiosClient.defaults.adapter = originalAdapter;
  });

  it('submits the selected fulfillmentType through the public order API', async () => {
    let submittedOrder;
    axiosClient.defaults.adapter = async (config) => {
      if (config.method === 'post' && config.url === '/orders') {
        submittedOrder = JSON.parse(config.data);
        return {
          data: { success: true, data: { id: 91 } },
          status: 201,
          statusText: 'Created',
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
          <CheckoutPage />
        </MemoryRouter>
      </QueryClientProvider>
    );

    fireEvent.click(
      screen.getByRole('button', { name: /xác nhận đặt hàng/i })
    );

    await waitFor(() => {
      expect(submittedOrder).toMatchObject({
        orderType: 'ONLINE',
        fulfillmentType: 'TAKEAWAY',
        paymentMethod: 'CASH',
      });
    });
    expect(submittedOrder).not.toHaveProperty('addressId');
    expect(submittedOrder).not.toHaveProperty('tableId');
  });
});
