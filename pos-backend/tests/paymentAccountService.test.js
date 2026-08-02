import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  findMany: vi.fn(),
  findUnique: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  updateMany: vi.fn(),
  remove: vi.fn(),
  storageDelete: vi.fn(),
}));

vi.mock('../src/config/prisma.js', () => {
  const paymentAccount = {
    findMany: mocks.findMany,
    findUnique: mocks.findUnique,
    create: mocks.create,
    update: mocks.update,
    updateMany: mocks.updateMany,
    delete: mocks.remove,
  };
  const client = {
    paymentAccount,
    $transaction: vi.fn(async callback => callback({ paymentAccount })),
  };
  return { default: client };
});

vi.mock('../src/modules/storage/runtime.js', () => ({
  getStorageModule: () => ({ delete: mocks.storageDelete }),
}));

import * as paymentAccounts from '../src/services/paymentAccountService.js';

beforeEach(() => vi.clearAllMocks());

describe('PaymentAccount static QR interface', () => {
  it('lists active QR accounts with usage state and excludes CASH', async () => {
    mocks.findMany.mockResolvedValue([
      { id: 1, type: 'MOMO', isActive: true, _count: { payments: 2 } },
    ]);

    await expect(paymentAccounts.getActivePaymentAccounts()).resolves.toEqual([
      { id: 1, type: 'MOMO', accountName: undefined, accountNumber: undefined, bankName: undefined, qrImageUrl: undefined },
    ]);
    expect(mocks.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { type: { in: ['BANKING', 'MOMO', 'VNPAY'] }, isActive: true },
    }));
  });

  it('activates a MOMO account by deactivating the previous account of that type', async () => {
    mocks.create.mockImplementation(async ({ data }) => ({ id: 2, ...data, _count: { payments: 0 } }));

    const result = await paymentAccounts.createPaymentAccount({
      type: 'MOMO',
      accountName: 'POS Store',
      accountNumber: '0901234567',
      bankName: 'must be removed',
      qrImageUrl: '/qr/momo.png',
      isActive: true,
    });

    expect(mocks.updateMany).toHaveBeenCalledWith({
      where: { type: 'MOMO', isActive: true },
      data: { isActive: false },
    });
    expect(mocks.create).toHaveBeenCalledWith({ data: expect.objectContaining({ bankName: null }) });
    expect(result.isUsed).toBe(false);
  });

  it('allows only active-state changes after an account has been used', async () => {
    mocks.findUnique.mockResolvedValue({
      id: 5, type: 'BANKING', accountName: 'A', accountNumber: '1', bankName: 'Bank',
      qrImageUrl: '/qr/a.png', isActive: true, _count: { payments: 1 },
    });
    mocks.update.mockResolvedValue({ id: 5, type: 'BANKING', isActive: false, _count: { payments: 1 } });

    await expect(paymentAccounts.updatePaymentAccount(5, { accountName: 'Changed' }))
      .rejects.toMatchObject({ status: 409 });
    await expect(paymentAccounts.updatePaymentAccount(5, { isActive: false }))
      .resolves.toMatchObject({ id: 5, isActive: false, isUsed: true });
  });

  it('prevents deletion of an account referenced by a Payment', async () => {
    mocks.findUnique.mockResolvedValue({ id: 5, qrImageUrl: '/qr/a.png', _count: { payments: 1 } });
    await expect(paymentAccounts.deletePaymentAccount(5)).rejects.toMatchObject({ status: 409 });
    expect(mocks.remove).not.toHaveBeenCalled();
    expect(mocks.storageDelete).not.toHaveBeenCalled();
  });
});
