// @vitest-environment jsdom

import React from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import {
  MemoryRouter,
  Outlet,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { useAuthStore } from '../stores/authStore.js';
import { CustomerProtectedRoute } from './guards.jsx';

function LoginDestination() {
  const location = useLocation();
  return <div>Customer login {location.search}</div>;
}

describe('customer route guard', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useAuthStore.getState().logout();
  });

  it('sends an anonymous customer to customer login and preserves the requested URL', () => {
    render(
      <MemoryRouter initialEntries={['/checkout?coupon=SAVE10']}>
        <Routes>
          <Route element={<CustomerProtectedRoute />}>
            <Route element={<Outlet />}>
              <Route path="/checkout" element={<div>Checkout</div>} />
            </Route>
          </Route>
          <Route path="/customer/login" element={<LoginDestination />} />
        </Routes>
      </MemoryRouter>
    );

    expect(
      screen.getByText(
        'Customer login ?redirect=%2Fcheckout%3Fcoupon%3DSAVE10'
      )
    ).toBeTruthy();
  });
});
