// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import axiosClient from './axiosClient.js';
import { useAuthStore } from '../stores/authStore.js';

const originalAdapter = axiosClient.defaults.adapter;

describe('axios refresh session flow', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useAuthStore.getState().login({
      user: { id: 42, roles: ['USER'] },
      token: 'expired-access-token',
    });
  });

  afterEach(() => {
    axiosClient.defaults.adapter = originalAdapter;
    useAuthStore.getState().logout();
  });

  it('refreshes through the HttpOnly cookie and retries the failed request once', async () => {
    const calls = [];
    axiosClient.defaults.adapter = async (config) => {
      calls.push({
        url: config.url,
        authorization: config.headers.Authorization,
      });

      if (config.url === '/auth/refresh') {
        return {
          status: 200,
          statusText: 'OK',
          headers: {},
          config,
          data: {
            success: true,
            data: { accessToken: 'rotated-access-token' },
          },
        };
      }

      if (config.headers.Authorization === 'Bearer expired-access-token') {
        const error = new Error('Unauthorized');
        error.config = config;
        error.response = { status: 401, data: { message: 'Expired' } };
        throw error;
      }

      return {
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
        data: { success: true, data: [{ id: 1 }] },
      };
    };

    await expect(axiosClient.get('/orders')).resolves.toEqual({
      success: true,
      data: [{ id: 1 }],
    });
    expect(useAuthStore.getState().token).toBe('rotated-access-token');
    expect(calls.map(({ url }) => url)).toEqual([
      '/orders',
      '/auth/refresh',
      '/orders',
    ]);
  });
});
