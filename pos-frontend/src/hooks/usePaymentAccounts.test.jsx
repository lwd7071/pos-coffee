// @vitest-environment jsdom

import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import axiosClient from '../api/axiosClient.js';
import { useActivePaymentAccount, useActivePaymentAccounts } from './usePaymentAccounts.js';

const originalAdapter = axiosClient.defaults.adapter;
const wrapper = ({ children }) => <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{children}</QueryClientProvider>;

describe('active PaymentAccount query', () => {
  afterEach(() => { axiosClient.defaults.adapter = originalAdapter; });

  it('returns the public active QR account array', async () => {
    axiosClient.defaults.adapter = async config => ({ data: { success: true, data: [{ id: 1, type: 'MOMO' }, { id: 2, type: 'VNPAY' }] }, status: 200, statusText: 'OK', headers: {}, config });
    const { result } = renderHook(() => useActivePaymentAccounts(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data.map(account => account.type)).toEqual(['MOMO', 'VNPAY']);
  });

  it('derives one requested account from the array contract', async () => {
    axiosClient.defaults.adapter = async config => ({ data: { success: true, data: [{ id: 7, type: 'BANKING' }] }, status: 200, statusText: 'OK', headers: {}, config });
    const { result } = renderHook(() => useActivePaymentAccount('BANKING'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({ id: 7, type: 'BANKING' });
  });
});
