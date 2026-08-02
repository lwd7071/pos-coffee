import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as cashService from '../src/services/cashService.js';
import prisma from '../src/config/prisma.js';

const { mockFindUniqueCategory, mockCreateCategory, mockCreateTransaction } = vi.hoisted(() => ({
  mockFindUniqueCategory: vi.fn(),
  mockCreateCategory: vi.fn(async (args) => ({ id: 1, ...args.data })),
  mockCreateTransaction: vi.fn(async (args) => ({ id: 1, ...args.data })),
}));

vi.mock('../src/config/prisma.js', () => ({
  default: {
    expenseCategory: {
      findMany: vi.fn(),
      findUnique: mockFindUniqueCategory,
      findFirst: vi.fn(),
      create: mockCreateCategory,
    },
    cashTransaction: {
      findMany: vi.fn(),
      create: mockCreateTransaction,
    }
  }
}));

describe('cashService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('createExpenseCategory', () => {
    it('should create a category successfully', async () => {
      prisma.expenseCategory.findFirst.mockResolvedValue(null);
      const data = { name: 'Tiền điện', description: 'Chi phí tiền điện' };

      const result = await cashService.createExpenseCategory(data);
      expect(result.name).toBe('Tiền điện');
    });

    it('should throw 409 if category name exists', async () => {
      prisma.expenseCategory.findFirst.mockResolvedValue({ id: 1, name: 'Tiền điện' });
      const data = { name: 'Tiền điện' };

      await expect(cashService.createExpenseCategory(data))
        .rejects.toMatchObject({ status: 409, message: 'Danh mục chi phí "Tiền điện" đã tồn tại.' });
    });
  });

  describe('createCashTransaction', () => {
    it('should create an INCOME transaction successfully with expenseCategoryId set to null', async () => {
      const data = {
        type: 'INCOME',
        referenceType: 'MANUAL',
        paymentMethod: 'CASH',
        amount: 500000,
        description: 'Thu tiền bán phế liệu',
        expenseCategoryId: 1 // should be ignored/nullified
      };

      const result = await cashService.createCashTransaction(2, data);
      expect(result.type).toBe('INCOME');
      expect(result.expenseCategoryId).toBeNull();
    });

    it('should create an EXPENSE transaction successfully if category exists', async () => {
      mockFindUniqueCategory.mockResolvedValue({ id: 1, name: 'Tiền điện' });
      const data = {
        type: 'EXPENSE',
        referenceType: 'MANUAL',
        paymentMethod: 'BANKING',
        amount: 2500000,
        description: 'Thanh toán tiền điện cửa hàng',
        expenseCategoryId: 1
      };

      const result = await cashService.createCashTransaction(2, data);
      expect(result.type).toBe('EXPENSE');
      expect(result.expenseCategoryId).toBe(1);
    });

    it('should throw 400 if expense category does not exist for EXPENSE type', async () => {
      mockFindUniqueCategory.mockResolvedValue(null);
      const data = {
        type: 'EXPENSE',
        referenceType: 'MANUAL',
        paymentMethod: 'BANKING',
        amount: 2500000,
        description: 'Thanh toán tiền điện cửa hàng',
        expenseCategoryId: 999
      };

      await expect(cashService.createCashTransaction(2, data))
        .rejects.toMatchObject({ status: 400, message: 'Danh mục chi phí không tồn tại.' });
    });
  });

  describe('getCashTransactionsSummary', () => {
    it('should calculate summary and group results correctly', async () => {
      const mockTransactions = [
        { type: 'INCOME', amount: 15000000, paymentMethod: 'CASH', createdAt: new Date('2026-07-10T00:00:00.000Z') },
        { type: 'INCOME', amount: 5000000, paymentMethod: 'BANKING', createdAt: new Date('2026-07-15T00:00:00.000Z') },
        { type: 'EXPENSE', amount: 3000000, paymentMethod: 'BANKING', createdAt: new Date('2026-07-20T00:00:00.000Z'), expenseCategory: { name: 'Tiền thuê mặt bằng' } },
        { type: 'INCOME', amount: 2000000, paymentMethod: 'MOMO', createdAt: new Date('2026-07-18T00:00:00.000Z') },
        { type: 'EXPENSE', amount: 500000, paymentMethod: 'VNPAY', createdAt: new Date('2026-07-19T00:00:00.000Z') },
        { type: 'INCOME', amount: 1000, paymentMethod: 'LEGACY_GATEWAY', createdAt: new Date('2026-07-21T00:00:00.000Z') },
      ];
      prisma.cashTransaction.findMany.mockResolvedValue(mockTransactions);

      const result = await cashService.getCashTransactionsSummary({
        from: '2026-07-01',
        to: '2026-07-31'
      });

      expect(result.totalIncome).toBe(22001000);
      expect(result.totalExpense).toBe(3500000);
      expect(result.netProfit).toBe(18501000);
      expect(result.byPaymentMethod.CASH.income).toBe(15000000);
      expect(result.byPaymentMethod.MOMO.income).toBe(2000000);
      expect(result.byPaymentMethod.VNPAY.expense).toBe(500000);
      expect(result.byPaymentMethod.LEGACY.income).toBe(1000);
      expect(Object.keys(result.byPaymentMethod)).toEqual(['CASH', 'BANKING', 'MOMO', 'VNPAY', 'LEGACY']);
      expect(result.byCategory[0].category).toBe('Tiền thuê mặt bằng');

      expect(prisma.cashTransaction.findMany).toHaveBeenCalledWith({
        where: {
          createdAt: {
            gte: new Date('2026-07-01T00:00:00.000Z'),
            lte: new Date('2026-07-31T23:59:59.999Z')
          }
        },
        include: {
          expenseCategory: {
            select: { name: true }
          }
        }
      });
    });
  });
});
