// @vitest-environment jsdom

import React from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import axiosClient from '../../api/axiosClient.js';
import { useAuthStore } from '../../stores/authStore.js';
import CustomerLogin from './CustomerLogin.jsx';

const originalAdapter = axiosClient.defaults.adapter;

describe('customer login', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useAuthStore.getState().logout();
  });

  afterEach(() => {
    axiosClient.defaults.adapter = originalAdapter;
  });

  it('stores the authenticated user and returns to the requested customer page', async () => {
    const authenticatedUser = {
      id: 42,
      name: 'Customer One',
      email: 'customer@example.com',
      roles: ['USER'],
    };
    axiosClient.defaults.adapter = async (config) => ({
      data: {
        success: true,
        data: {
          user: authenticatedUser,
          accessToken: 'customer-access-token',
        },
      },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    });
    const user = userEvent.setup();

    const { container } = render(
      <MemoryRouter initialEntries={['/customer/login?redirect=/checkout']}>
        <Routes>
          <Route path="/customer/login" element={<CustomerLogin />} />
          <Route path="/checkout" element={<div>Checkout destination</div>} />
        </Routes>
      </MemoryRouter>
    );

    await user.type(
      container.querySelector('input[type="email"]'),
      'customer@example.com'
    );
    await user.type(
      container.querySelector('input[type="password"]'),
      'correct-password'
    );
    await user.click(container.querySelector('button[type="submit"]'));

    expect(await screen.findByText('Checkout destination')).toBeTruthy();
    await waitFor(() => {
      expect(useAuthStore.getState()).toMatchObject({
        user: authenticatedUser,
        token: 'customer-access-token',
        isAuthenticated: true,
      });
    });
  });
});
