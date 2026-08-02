// @vitest-environment jsdom

import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import PaymentModal from './PaymentModal.jsx';

const mocks = vi.hoisted(() => ({
  createOrder: vi.fn(),
  clearCart: vi.fn(),
}));

vi.mock('../../api/orderApi.js', () => ({
  orderApi: { createOrder: mocks.createOrder },
}));

vi.mock('../../hooks/usePaymentAccounts.js', () => ({
  useActivePaymentAccounts: () => ({ data: [{ id: 11, type: 'BANKING', accountName: 'Bank', qrImageUrl: '/bank.png' }] }),
}));

vi.mock('../../stores/cartStore.js', () => ({
  useCartStore: (selector) => selector({ clearCart: mocks.clearCart }),
}));

vi.mock('./TransferPaymentStep.jsx', () => ({
  default: ({ onSuccess }) => (
    <button type="button" onClick={onSuccess}>Confirm transfer</button>
  ),
}));

vi.mock('./PrintReceipt.jsx', () => ({ default: () => null }));

const cart = {
  couponCode: null,
  items: [{ productId: 42, quantity: 2, notes: 'less ice' }],
};

function renderPayment({ cartKey = 'counter', tableId = null, isCounterOrder = true } = {}) {
  return render(
    <MemoryRouter>
      <PaymentModal
        isOpen
        onClose={() => {}}
        cartKey={cartKey}
        tableId={tableId}
        isCounterOrder={isCounterOrder}
        cart={cart}
        subtotal={100000}
        discount={0}
        total={100000}
      />
    </MemoryRouter>
  );
}

describe('counter payment', () => {
  beforeEach(() => {
    mocks.createOrder.mockReset();
    mocks.clearCart.mockReset();
  });

  afterEach(cleanup);

  it('posts a no-table IN_STORE cash order and clears only the counter cart', async () => {
    mocks.createOrder.mockResolvedValue({ data: { id: 5, orderCode: 'ORD-5' } });
    renderPayment();

    fireEvent.click(screen.getByRole('button', { name: /Ti.n m.t/i }));

    await waitFor(() => expect(mocks.createOrder).toHaveBeenCalledTimes(1));
    const payload = mocks.createOrder.mock.calls[0][0];
    expect(payload).toEqual({
      tableId: null,
      orderType: 'IN_STORE',
      paymentMethod: 'CASH',
      couponCode: null,
      items: [{ productId: 42, quantity: 2, notes: 'less ice' }],
    });
    expect(payload).not.toHaveProperty('fulfillmentType');
    expect(payload).not.toHaveProperty('addressId');
    await waitFor(() => expect(mocks.clearCart).toHaveBeenCalledWith('counter'));
  });
  it('keeps the counter cart until a BANKING order is confirmed manually', async () => {
    mocks.createOrder.mockResolvedValue({ data: { id: 6, orderCode: 'ORD-6' } });
    renderPayment();

    fireEvent.click(screen.getByRole('button', { name: /Ng.n h.ng/i }));

    expect(await screen.findByRole('button', { name: 'Confirm transfer' })).toBeTruthy();
    expect(mocks.createOrder.mock.calls[0][0]).toMatchObject({
      tableId: null,
      orderType: 'IN_STORE',
      paymentMethod: 'BANKING',
      paymentAccountId: 11,
    });
    expect(mocks.clearCart).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Confirm transfer' }));
    expect(mocks.clearCart).toHaveBeenCalledWith('counter');
    expect(screen.getByRole('button', { name: 'T\u1ea1o \u0111\u01a1n ti\u1ebfp theo' })).toBeTruthy();
  });

  it('keeps the counter cart when order creation fails', async () => {
    mocks.createOrder.mockRejectedValue(new Error('network failed'));
    renderPayment();

    fireEvent.click(screen.getByRole('button', { name: /Ti.n m.t/i }));

    await waitFor(() => expect(mocks.createOrder).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.getByText(/th.t b.i/i)).toBeTruthy());
    expect(mocks.clearCart).not.toHaveBeenCalled();
  });

  it('preserves a real table id and clears the matching table cart', async () => {
    mocks.createOrder.mockResolvedValue({ data: { id: 7, orderCode: 'ORD-7' } });
    renderPayment({ cartKey: 9, tableId: 9, isCounterOrder: false });

    fireEvent.click(screen.getByRole('button', { name: /Ti.n m.t/i }));

    await waitFor(() => expect(mocks.createOrder).toHaveBeenCalledTimes(1));
    expect(mocks.createOrder.mock.calls[0][0]).toMatchObject({ tableId: 9 });
    expect(mocks.clearCart).toHaveBeenCalledWith(9);
  });

});
