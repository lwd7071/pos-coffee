// @vitest-environment jsdom

import React from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore.js';
import { useCustomerCartStore } from '../../stores/customerCartStore.js';
import CustomerHeader from './CustomerHeader.jsx';

describe('customer mobile navigation', () => {
  beforeEach(() => {
    useAuthStore.setState({
      user: {
        id: 7,
        name: 'Customer',
        email: 'customer@example.com',
        roles: ['USER'],
      },
      token: 'token',
    });
    useCustomerCartStore.setState({ items: [] });
  });

  afterEach(() => {
    cleanup();
  });

  it('exposes customer destinations from a keyboard-operable mobile menu', async () => {
    render(
      <MemoryRouter initialEntries={['/menu']}>
        <CustomerHeader />
      </MemoryRouter>
    );

    await userEvent.click(
      screen.getByRole('button', { name: 'Mở điều hướng khách hàng' })
    );

    const navigation = screen.getByRole('navigation', {
      name: 'Điều hướng khách hàng trên thiết bị di động',
    });
    expect(navigation).toBeTruthy();
    expect(within(navigation).getByRole('link', {
      name: 'Đơn Hàng Của Tôi - di động',
    })).toBeTruthy();
    expect(within(navigation).getByRole('link', {
      name: 'Sổ Địa Chỉ - di động',
    })).toBeTruthy();
  });
});
