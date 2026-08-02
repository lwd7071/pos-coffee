// @vitest-environment jsdom

import React from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import axiosClient from '../../api/axiosClient.js';
import { useAuthStore } from '../../stores/authStore.js';
import { useCustomerCartStore } from '../../stores/customerCartStore.js';
import CheckoutPage from './CheckoutPage.jsx';

const originalAdapter = axiosClient.defaults.adapter;
describe('customer checkout payment choices', () => {
  beforeEach(() => {
    useAuthStore.setState({ user: { id: 7, name: 'Customer', roles: ['USER'] }, token: 'test-token' });
    useCustomerCartStore.setState({ items: [{ productId: 11, name: 'Espresso', price: 30000, quantity: 1, notes: '' }], deliveryType: 'TAKEAWAY', selectedAddressId: null, couponCode: null, discountAmount: 0, paymentMethod: 'CASH' });
    axiosClient.defaults.adapter = async config => ({
      data: { success: true, data: config.url.includes('/payment-accounts/active') ? [
        { id: 21, type: 'BANKING', accountName: 'Bank', qrImageUrl: '/bank.png' },
        { id: 22, type: 'MOMO', accountName: 'MoMo', qrImageUrl: '/momo.png' },
        { id: 23, type: 'VNPAY', accountName: 'VNPay', qrImageUrl: '/vnpay.png' },
      ] : [] }, status: 200, statusText: 'OK', headers: {}, config,
    });
  });
  afterEach(() => { cleanup(); axiosClient.defaults.adapter = originalAdapter; });

  it('exposes CASH and each active static QR account as accessible radio choices', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(<QueryClientProvider client={queryClient}><MemoryRouter><CheckoutPage /></MemoryRouter></QueryClientProvider>);
    expect(await screen.findByRole('radiogroup', { name: 'Ph\u01b0\u01a1ng th\u1ee9c thanh to\u00e1n' })).toBeTruthy();
    expect(await screen.findByRole('radio', { name: /Chuy.n kho.n ng.n h.ng/i })).toBeTruthy();
    expect(screen.getByRole('radio', { name: /Ti.n m.t/i })).toBeTruthy();
    expect(screen.getByRole('radio', { name: /MoMo/i })).toBeTruthy();
    expect(screen.getByRole('radio', { name: /VNPay/i })).toBeTruthy();
    expect(screen.queryByText(/VietQR/i)).toBeNull();
  });
});
