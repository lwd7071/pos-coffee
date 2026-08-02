import { afterEach, describe, expect, it } from 'vitest';
import axiosClient from './axiosClient.js';
import { orderApi } from './orderApi.js';

const originalAdapter = axiosClient.defaults.adapter;

describe('orderApi.getOrders', () => {
  afterEach(() => {
    axiosClient.defaults.adapter = originalAdapter;
  });

  it('omits empty filters while preserving pagination and meaningful values', async () => {
    let requestParams;
    axiosClient.defaults.adapter = async (config) => {
      requestParams = config.params;
      return {
        data: { success: true, data: [] },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };

    await orderApi.getOrders({
      search: '',
      status: null,
      orderType: undefined,
      startDate: '',
      endDate: '',
      page: 1,
      limit: 10,
      includeArchived: false,
      offset: 0,
    });

    expect(requestParams).toEqual({
      page: 1,
      limit: 10,
      includeArchived: false,
      offset: 0,
    });
  });

  it('preserves selected order filters', async () => {
    let requestParams;
    axiosClient.defaults.adapter = async (config) => {
      requestParams = config.params;
      return {
        data: { success: true, data: [] },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };

    await orderApi.getOrders({
      status: 'PENDING',
      orderType: 'IN_STORE',
      startDate: '2026-07-01',
      endDate: '2026-07-29',
    });

    expect(requestParams).toEqual({
      status: 'PENDING',
      orderType: 'IN_STORE',
      startDate: '2026-07-01',
      endDate: '2026-07-29',
    });
  });
});
