// @vitest-environment jsdom

import React from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { useCustomerCartStore } from '../../stores/customerCartStore.js';
import CartPage from './CartPage.jsx';

describe('customer cart fulfillment summary', () => {
  beforeEach(() => {
    useCustomerCartStore.setState({
      items: [
        {
          productId: 11,
          name: 'Espresso',
          price: 30000,
          quantity: 1,
          notes: '',
        },
      ],
      deliveryType: 'TAKEAWAY',
      discountAmount: 0,
      couponCode: null,
    });
  });

  it('shows the selected persisted fulfillment mode before checkout', () => {
    render(
      <MemoryRouter>
        <CartPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Tự đến lấy')).toBeTruthy();
  });
});
