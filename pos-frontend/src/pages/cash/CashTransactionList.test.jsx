// @vitest-environment jsdom

import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import CashTransactionList from './CashTransactionList.jsx';

vi.mock('../../hooks/useCash.js', () => ({
  useCashTransactions: () => ({
    data: [{ id: 1, type: 'INCOME', paymentMethod: 'LEGACY_GATEWAY', amount: 1000, description: 'legacy entry', createdAt: '2026-01-01T00:00:00.000Z' }],
    isLoading: false,
  }),
  useCashSummary: () => ({ data: { totalIncome: 1000, totalExpense: 0, netProfit: 1000 }, isLoading: false }),
  useExpenseCategories: () => ({ data: [] }),
  useCreateCashTransaction: () => ({ mutate: vi.fn(), isPending: false }),
}));

describe('cash transaction payment methods', () => {
  afterEach(cleanup);

  it('offers all supported methods and labels unknown rows generically', () => {
    render(<CashTransactionList />);

    expect(screen.getByText(/Ph..ng th.c kh.ng x.c ..nh/i)).toBeTruthy();
    expect(screen.getByRole('option', { name: /CASH/ })).toBeTruthy();
    expect(screen.getByRole('option', { name: /BANKING/ })).toBeTruthy();
    expect(screen.getByRole('option', { name: /MoMo/i })).toBeTruthy();
    expect(screen.getByRole('option', { name: /VNPay/i })).toBeTruthy();
  });
});
