// @vitest-environment jsdom

import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import TransferPaymentStep from './TransferPaymentStep.jsx';

vi.mock('../../hooks/useOrders.js', () => ({
  useUpdateOrderStatus: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

describe('POS static QR transfer details', () => {
  afterEach(cleanup);

  it('labels a MOMO receiver as a wallet and phone number', () => {
    render(
      <TransferPaymentStep
        account={{ type: 'MOMO', accountName: 'POS TEST', accountNumber: '0901234567', qrImageUrl: null }}
        amount={45000}
        orderId={31}
        orderCode="ORD-31"
        onSuccess={() => {}}
        onCancel={() => {}}
      />
    );

    expect(screen.getByText('Ví điện tử:')).toBeTruthy();
    expect(screen.getByText('MoMo')).toBeTruthy();
    expect(screen.getByText('Số điện thoại:')).toBeTruthy();
    expect(screen.getByText('Chủ ví:')).toBeTruthy();
    expect(screen.queryByText('Ngân hàng:')).toBeNull();
  });
});