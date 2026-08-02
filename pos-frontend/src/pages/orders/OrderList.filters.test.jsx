// @vitest-environment jsdom

import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import axiosClient from '../../api/axiosClient.js';
import OrderList from './OrderList.jsx';

const originalAdapter = axiosClient.defaults.adapter;

describe('staff order list filters', () => {
  afterEach(() => {
    cleanup();
    axiosClient.defaults.adapter = originalAdapter;
  });

  it('loads, applies meaningful filters, and clears without sending empty query values', async () => {
    const requests = [];
    axiosClient.defaults.adapter = async (config) => {
      requests.push(config.params);
      return {
        data: { success: true, data: [] },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: 0 } },
    });
    const { container } = render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <OrderList />
        </MemoryRouter>
      </QueryClientProvider>
    );

    await waitFor(() => expect(requests).toEqual([{}]));

    const searchInput = container.querySelector('input:not([type="date"])');
    const [startDateInput, endDateInput] = container.querySelectorAll('input[type="date"]');
    const actionButtons = container.querySelectorAll('button');
    const clearButton = actionButtons[actionButtons.length - 2];
    const applyButton = actionButtons[actionButtons.length - 1];

    fireEvent.change(searchInput, { target: { value: 'ORD-100' } });
    fireEvent.change(startDateInput, { target: { value: '2026-07-01' } });
    fireEvent.change(endDateInput, { target: { value: '2026-07-29' } });
    fireEvent.click(applyButton);

    await waitFor(() =>
      expect(requests.at(-1)).toEqual({
        search: 'ORD-100',
        startDate: '2026-07-01',
        endDate: '2026-07-29',
      })
    );

    fireEvent.click(clearButton);

    await waitFor(() => expect(requests.at(-1)).toEqual({}));
    expect(requests.flatMap(Object.values)).not.toContain('');
  });
});
