// @vitest-environment jsdom

import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PaymentAccountList from './PaymentAccountList.jsx';

vi.mock('../../hooks/usePaymentAccounts.js', () => ({
  usePaymentAccounts: () => ({ data: [{ id: 1, type: 'MOMO', accountName: 'POS Store', accountNumber: '0901234567', qrImageUrl: '/momo.png', isActive: true, isUsed: true }], isLoading: false }),
  useCreatePaymentAccount: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUpdatePaymentAccount: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useDeletePaymentAccount: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

describe('payment account methods', () => {
  afterEach(cleanup);

  it('offers CASH and all three static QR account types and locks used accounts', async () => {
    render(<PaymentAccountList />);
    expect(screen.getByText('MOMO')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: /S.a/i }));
    expect(screen.getByLabelText(/Lo.i ph..ng th.c/i).disabled).toBe(true);
    expect(screen.getByLabelText(/K.ch ho.t/i).disabled).toBe(false);
    await userEvent.click(screen.getByRole('button', { name: /^H.y$/i }));

    await userEvent.click(screen.getByRole('button', { name: /Th.m t.i kho.n/i }));
    expect(screen.getByRole('option', { name: /BANKING/ })).toBeTruthy();
    expect(screen.getByRole('option', { name: /MOMO/ })).toBeTruthy();
    expect(screen.getByRole('option', { name: /VNPAY/ })).toBeTruthy();
    expect(screen.getByRole('option', { name: /CASH/ })).toBeTruthy();
  });
});
