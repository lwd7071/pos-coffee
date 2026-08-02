// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import axiosClient from './axiosClient.js';
import { authApi } from './authApi.js';
import { useAuthStore } from '../stores/authStore.js';

const originalAdapter = axiosClient.defaults.adapter;

describe('axios 401 session handling', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useAuthStore.getState().login({
      user: { id: 1, roles: ['USER'] },
      token: 'existing-token',
    });
  });

  afterEach(() => {
    axiosClient.defaults.adapter = originalAdapter;
    useAuthStore.getState().logout();
  });

  it('does not clear the current session or redirect for rejected login credentials', async () => {
    axiosClient.defaults.adapter = async (config) => {
      const error = new Error('Unauthorized');
      error.config = config;
      error.response = { status: 401, data: { message: 'Invalid login' } };
      throw error;
    };

    await expect(
      authApi.login({ email: 'wrong@example.com', password: 'wrong' })
    ).rejects.toThrow('Unauthorized');
    expect(useAuthStore.getState()).toMatchObject({
      token: 'existing-token',
      isAuthenticated: true,
    });
  });
});
