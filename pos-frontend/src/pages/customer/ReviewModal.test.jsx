// @vitest-environment jsdom

import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import axiosClient from '../../api/axiosClient.js';
import ReviewModal from './ReviewModal.jsx';

const toastFakes = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
}));

vi.mock('sonner', () => ({ toast: toastFakes }));

const originalAdapter = axiosClient.defaults.adapter;

const renderModal = (props = {}) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  const onOpenChange = props.onOpenChange || vi.fn();
  render(
    <QueryClientProvider client={queryClient}>
      <ReviewModal
        open
        order={{ id: 12, orderCode: 'ORD-12' }}
        onOpenChange={onOpenChange}
        {...props}
      />
    </QueryClientProvider>
  );
  return { onOpenChange, queryClient };
};

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  axiosClient.defaults.adapter = originalAdapter;
});

describe('ReviewModal', () => {
  it('requires a rating and limits the optional comment to 500 characters', async () => {
    const user = userEvent.setup();
    renderModal();

    await user.click(screen.getByRole('button', { name: 'Gửi đánh giá' }));
    expect((await screen.findByRole('alert')).textContent).toContain('Vui lòng chọn mức độ hài lòng.');

    const comment = screen.getByLabelText(/Nhận xét/);
    expect(comment.maxLength).toBe(500);
    fireEvent.change(comment, { target: { value: 'a'.repeat(500) } });
    expect(comment.value).toHaveLength(500);
    expect(screen.getByText('500/500')).toBeTruthy();
  });

  it('submits the selected rating and comment then closes on success', async () => {
    let request;
    axiosClient.defaults.adapter = async (config) => {
      request = config;
      return {
        data: { success: true, data: { id: 8 } },
        status: 201,
        statusText: 'Created',
        headers: {},
        config,
      };
    };
    const user = userEvent.setup();
    const { onOpenChange } = renderModal();

    await user.click(screen.getByRole('radio', { name: /Hài lòng/ }));
    await user.type(screen.getByLabelText(/Nhận xét/), 'Cà phê ngon');
    await user.click(screen.getByRole('button', { name: 'Gửi đánh giá' }));

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(JSON.parse(request.data)).toEqual({
      rating: 'SATISFIED',
      comment: 'Cà phê ngon',
    });
    expect(toastFakes.success).toHaveBeenCalledWith('Cảm ơn bạn đã đánh giá đơn hàng.');
  });

  it('closes immediately and shows the required toast on 409 conflict', async () => {
    axiosClient.defaults.adapter = async (config) => Promise.reject({
      config,
      response: {
        status: 409,
        data: { message: 'Đơn hàng này đã được đánh giá trước đó.' },
      },
    });
    const user = userEvent.setup();
    const { onOpenChange } = renderModal();

    await user.click(screen.getByRole('radio', { name: /Bình thường/ }));
    await user.click(screen.getByRole('button', { name: 'Gửi đánh giá' }));

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(toastFakes.error).toHaveBeenCalledWith('Đơn hàng này đã được đánh giá trước đó');
  });
});