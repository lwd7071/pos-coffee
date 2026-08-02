// @vitest-environment jsdom

import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import axiosClient from '../../api/axiosClient.js';
import { MENU_CONFIG } from '../../routes/menuConfig.js';
import ReviewManagementPage from './ReviewManagementPage.jsx';

const originalAdapter = axiosClient.defaults.adapter;

const renderPage = (requests, aiOverrides = {}) => {
  axiosClient.defaults.adapter = async (config) => {
    requests.push({ url: config.url, params: config.params });
    if (config.url === '/admin/reviews/analytics') {
      return {
        data: {
          success: true,
          data: {
            total: 1,
            counts: { SATISFIED: 1, NEUTRAL: 0, UNSATISFIED: 0 },
            percentages: { SATISFIED: 100, NEUTRAL: 0, UNSATISFIED: 0 },
            ...(config.params?.generateReport === true && {
              aiReport: {
                summary: 'Tóm tắt tổng quan',
                strengths: ['Ngon'],
                weaknesses: ['Dở'],
                recommendation: 'Cải thiện'
              },
              aiReportError: false,
              aiReportMeta: { sampleSize: 1, sampleLimit: 50 },
              ...aiOverrides
            })
          },
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    }
    return {
      data: {
        success: true,
        data: [{
          id: 8,
          orderId: 12,
          customerId: 41,
          rating: 'SATISFIED',
          comment: 'Cà phê ngon',
          createdAt: '2026-08-02T03:00:00.000Z',
          order: { id: 12, orderCode: 'ORD-12' },
          customer: { id: 41, name: 'Lan', email: 'lan@example.com' },
        }],
        meta: { pagination: { page: config.params?.page || 1, limit: 10, total: 11, totalPages: 2 } },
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
      <ReviewManagementPage />
    </QueryClientProvider>
  );
};

afterEach(() => {
  cleanup();
  axiosClient.defaults.adapter = originalAdapter;
});

describe('ReviewManagementPage', () => {
  it('converts a selected month into date-only start/end without sending period', async () => {
    const requests = [];
    const user = userEvent.setup();
    renderPage(requests);
    await waitFor(() => expect(requests.some((request) => request.url === '/admin/reviews/analytics')).toBe(true));

    await user.click(screen.getByRole('button', { name: 'Theo tháng' }));
    fireEvent.change(screen.getByLabelText('Tháng báo cáo'), { target: { value: '2026-02' } });
    await user.click(screen.getByRole('button', { name: 'Xem báo cáo' }));

    await waitFor(() => {
      const analyticsRequests = requests.filter((request) => request.url === '/admin/reviews/analytics');
      expect(analyticsRequests.at(-1).params).toEqual({
        startDate: '2026-02-01',
        endDate: '2026-02-28',
      });
    });
    expect(requests.some((request) => 'period' in (request.params || {}))).toBe(false);
  });

  it('filters and paginates the list while showing an AI placeholder', async () => {
    const requests = [];
    const user = userEvent.setup();
    renderPage(requests);

    expect(await screen.findByText('#ORD-12')).toBeTruthy();

    await user.selectOptions(screen.getByLabelText('Mức đánh giá'), 'SATISFIED');
    fireEvent.change(screen.getByLabelText('Từ ngày'), { target: { value: '2026-08-01' } });
    fireEvent.change(screen.getByLabelText('Đến ngày'), { target: { value: '2026-08-31' } });
    await user.click(screen.getByRole('button', { name: /Áp dụng/ }));

    await waitFor(() => {
      const listRequests = requests.filter((request) => request.url === '/admin/reviews');
      expect(listRequests.at(-1).params).toEqual({
        page: 1,
        limit: 10,
        rating: 'SATISFIED',
        startDate: '2026-08-01',
        endDate: '2026-08-31',
      });
    });

    await user.click(screen.getByRole('button', { name: /Sau/ }));
    await waitFor(() => {
      const listRequests = requests.filter((request) => request.url === '/admin/reviews');
      expect(listRequests.at(-1).params.page).toBe(2);
    });
  });

  it('sends a fresh AI request on every click for the same date range', async () => {
    const requests = [];
    const user = userEvent.setup();
    renderPage(requests);
    await waitFor(() => expect(requests.some((request) => request.url === '/admin/reviews/analytics')).toBe(true));

    const generateBtn = await screen.findByRole('button', { name: 'Tạo báo cáo AI' });
    await user.click(generateBtn);

    await waitFor(() => {
      const aiRequests = requests.filter(
        (request) => request.url === '/admin/reviews/analytics'
          && request.params?.generateReport === true
      );
      expect(aiRequests).toHaveLength(1);
    });

    await user.click(generateBtn);

    await waitFor(() => {
      const aiRequests = requests.filter(
        (request) => request.url === '/admin/reviews/analytics'
          && request.params?.generateReport === true
      );
      expect(aiRequests).toHaveLength(2);
    });

    expect(await screen.findByText('Tóm tắt tổng quan')).toBeTruthy();
    expect(screen.getByText('Đã phân tích 1/50 nhận xét mới nhất')).toBeTruthy();
    expect(screen.getByText('Ngon')).toBeTruthy();
    expect(screen.getByText('Dở')).toBeTruthy();
    expect(screen.getByText('Cải thiện')).toBeTruthy();
  });

  it('keeps statistics visible and explains an AI provider failure', async () => {
    const requests = [];
    const user = userEvent.setup();
    renderPage(requests, {
      aiReport: null,
      aiReportError: true,
      aiReportMeta: { sampleSize: 1, sampleLimit: 50 },
    });

    await user.click(await screen.findByRole('button', { name: 'Tạo báo cáo AI' }));

    expect(await screen.findByText('Không thể tạo báo cáo AI lúc này. Thống kê vẫn được giữ nguyên.')).toBeTruthy();
    expect(screen.getByText('Tổng đánh giá')).toBeTruthy();
  });
  it('explains when the selected range has no written comments', async () => {
    const requests = [];
    const user = userEvent.setup();
    renderPage(requests, {
      aiReport: null,
      aiReportError: false,
      aiReportMeta: { sampleSize: 0, sampleLimit: 50 },
    });

    await user.click(await screen.findByRole('button', { name: 'Tạo báo cáo AI' }));

    expect(await screen.findByText('Không có nhận xét bằng chữ trong khoảng đã chọn để AI phân tích.')).toBeTruthy();
  });
  it('exposes Review navigation only in the ADMIN menu', () => {
    expect(MENU_CONFIG.ADMIN).toContainEqual({
      label: 'Đánh giá',
      path: '/reviews',
      icon: 'MessageSquareHeart',
    });
    expect(MENU_CONFIG.STAFF.some((item) => item.path === '/reviews')).toBe(false);
  });
});