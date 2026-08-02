// @vitest-environment jsdom

import React from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import axiosClient from '../../api/axiosClient.js';
import { useAuthStore } from '../../stores/authStore.js';
import CustomerRegister from './CustomerRegister.jsx';

const originalAdapter = axiosClient.defaults.adapter;

describe('customer registration', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useAuthStore.getState().logout();
  });

  afterEach(() => {
    axiosClient.defaults.adapter = originalAdapter;
  });

  it('automatically logs in the new customer and opens the menu', async () => {
    const registeredUser = {
      id: 43,
      name: 'New Customer',
      email: 'new@example.com',
      roles: ['USER'],
    };
    axiosClient.defaults.adapter = async (config) => ({
      data:
        config.url === '/auth/register'
          ? { success: true, data: { id: registeredUser.id } }
          : {
              success: true,
              data: {
                user: registeredUser,
                accessToken: 'registered-customer-token',
              },
            },
      status: config.url === '/auth/register' ? 201 : 200,
      statusText: 'OK',
      headers: {},
      config,
    });
    const user = userEvent.setup();

    const { container } = render(
      <MemoryRouter initialEntries={['/customer/register']}>
        <Routes>
          <Route path="/customer/register" element={<CustomerRegister />} />
          <Route path="/menu" element={<div>Customer menu</div>} />
        </Routes>
      </MemoryRouter>
    );

    const textInputs = container.querySelectorAll('input[type="text"]');
    await user.type(textInputs[0], registeredUser.name);
    await user.type(
      container.querySelector('input[type="email"]'),
      registeredUser.email
    );
    await user.type(textInputs[1], '0901234567');
    await user.type(
      container.querySelector('input[type="password"]'),
      'correct-password'
    );
    await user.click(container.querySelector('button[type="submit"]'));

    expect(await screen.findByText('Customer menu')).toBeTruthy();
    await waitFor(() => {
      expect(useAuthStore.getState()).toMatchObject({
        user: registeredUser,
        token: 'registered-customer-token',
        isAuthenticated: true,
      });
    });
  });
});
