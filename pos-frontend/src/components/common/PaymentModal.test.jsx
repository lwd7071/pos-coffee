// @vitest-environment jsdom

import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import PaymentModal from './PaymentModal.jsx';

vi.mock('../../hooks/usePaymentAccounts.js', () => ({
  useActivePaymentAccounts: () => ({ data: [
    { id: 11, type: 'BANKING' }, { id: 12, type: 'MOMO' }, { id: 13, type: 'VNPAY' },
  ] }),
}));

describe('POS payment choices', () => {
  afterEach(cleanup);

  it('offers CASH and every active static QR account', () => {
    render(
      <MemoryRouter>
        <PaymentModal
          isOpen
          onClose={() => {}}
          tableId={1}
          cart={{ items: [], couponCode: null }}
          subtotal={0}
          discount={0}
          total={0}
        />
      </MemoryRouter>
    );

    expect(screen.getByRole('button', { name: /Ti.n m.t/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Ng.n h.ng/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /MoMo/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /VNPay/i })).toBeTruthy();
  });
});
