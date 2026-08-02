import { afterEach, describe, expect, it } from 'vitest';
import axiosClient from './axiosClient.js';
import { reviewApi } from './reviewApi.js';

const originalAdapter = axiosClient.defaults.adapter;

const okResponse = (config) => ({
  data: { success: true, data: [] },
  status: 200,
  statusText: 'OK',
  headers: {},
  config,
});

afterEach(() => {
  axiosClient.defaults.adapter = originalAdapter;
});

describe('reviewApi', () => {
  it('creates a review through the nested order resource', async () => {
    let request;
    axiosClient.defaults.adapter = async (config) => {
      request = config;
      return okResponse(config);
    };

    await reviewApi.createReview(12, { rating: 'SATISFIED', comment: 'Ngon' });

    expect(request.method).toBe('post');
    expect(request.url).toBe('/orders/12/review');
    expect(JSON.parse(request.data)).toEqual({ rating: 'SATISFIED', comment: 'Ngon' });
  });

  it('lists admin reviews with only meaningful filters', async () => {
    let request;
    axiosClient.defaults.adapter = async (config) => {
      request = config;
      return okResponse(config);
    };

    await reviewApi.getReviews({ rating: 'NEUTRAL', startDate: '', page: 2, limit: 10 });

    expect(request.url).toBe('/admin/reviews');
    expect(request.params).toEqual({ rating: 'NEUTRAL', page: 2, limit: 10 });
  });

  it('loads one analytics overview for the selected date range', async () => {
    let request;
    axiosClient.defaults.adapter = async (config) => {
      request = config;
      return okResponse(config);
    };

    await reviewApi.getAnalytics({ startDate: '2026-08-01', endDate: '2026-08-31' });

    expect(request.url).toBe('/admin/reviews/analytics');
    expect(request.params).toEqual({ startDate: '2026-08-01', endDate: '2026-08-31' });
  });
});