// @vitest-environment jsdom

import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import axiosClient from '../api/axiosClient.js';
import {
  REVIEW_QUERY_KEYS,
  useAdminReviewAnalytics,
  useAdminReviews,
  useCreateReview,
} from './useReviews.js';

const originalAdapter = axiosClient.defaults.adapter;

const makeWrapper = (queryClient) => function Wrapper({ children }) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
};

afterEach(() => {
  axiosClient.defaults.adapter = originalAdapter;
});

describe('Review query keys and invalidation', () => {
  it('uses the approved admin list and analytics query keys', async () => {
    axiosClient.defaults.adapter = async (config) => ({
      data: { success: true, data: [] },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const filters = { startDate: '2026-08-01' };
    const wrapper = makeWrapper(queryClient);

    const list = renderHook(() => useAdminReviews(filters), { wrapper });
    const analytics = renderHook(() => useAdminReviewAnalytics(filters), { wrapper });
    await waitFor(() => expect(list.result.current.isSuccess).toBe(true));
    await waitFor(() => expect(analytics.result.current.isSuccess).toBe(true));

    expect(queryClient.getQueryState(REVIEW_QUERY_KEYS.adminReviews(filters))).toBeDefined();
    expect(queryClient.getQueryState(REVIEW_QUERY_KEYS.adminAnalytics(filters))).toBeDefined();
  });

  it('invalidates customer list and detail after a successful review', async () => {
    axiosClient.defaults.adapter = async (config) => ({
      data: { success: true, data: { id: 8 } },
      status: 201,
      statusText: 'Created',
      headers: {},
      config,
    });
    const queryClient = new QueryClient();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries').mockResolvedValue();
    const { result } = renderHook(() => useCreateReview(), {
      wrapper: makeWrapper(queryClient),
    });

    await act(() => result.current.mutateAsync({
      orderId: 12,
      rating: 'SATISFIED',
      comment: 'Ngon',
    }));

    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['customer-orders'] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['customer-order'] });
  });

  it('also invalidates customer caches on a 409 conflict', async () => {
    axiosClient.defaults.adapter = async (config) => Promise.reject({
      config,
      response: { status: 409, data: { message: 'Đã đánh giá' } },
    });
    const queryClient = new QueryClient({
      defaultOptions: { mutations: { retry: false } },
    });
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries').mockResolvedValue();
    const { result } = renderHook(() => useCreateReview(), {
      wrapper: makeWrapper(queryClient),
    });

    await expect(act(() => result.current.mutateAsync({
      orderId: 12,
      rating: 'NEUTRAL',
    }))).rejects.toMatchObject({ response: { status: 409 } });

    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['customer-orders'] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['customer-order'] });
  });
});