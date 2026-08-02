import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as stockService from '../src/services/stockService.js';
import prisma from '../src/config/prisma.js';

const { mockFindUnique, mockUpdateIngredient, mockUpdateManyIngredient, mockCreateStockImport, mockCreateStockAdjustment } = vi.hoisted(() => ({
  mockFindUnique: vi.fn(),
  mockUpdateIngredient: vi.fn(async (args) => ({ id: 1, ...args.data })),
  mockUpdateManyIngredient: vi.fn(async () => ({ count: 1 })),
  mockCreateStockImport: vi.fn(async (args) => ({ id: 1, ...args.data })),
  mockCreateStockAdjustment: vi.fn(async (args) => ({ id: 1, ...args.data })),
}));

vi.mock('../src/config/prisma.js', () => ({
  default: {
    $transaction: vi.fn(async (callback) => {
      return callback({
        ingredient: {
          findUnique: mockFindUnique,
          update: mockUpdateIngredient,
          updateMany: mockUpdateManyIngredient,
        },
        stockImport: {
          create: mockCreateStockImport,
        },
        stockAdjustment: {
          create: mockCreateStockAdjustment,
        }
      });
    }),
    stockImport: {
      findMany: vi.fn(),
    },
    stockAdjustment: {
      findMany: vi.fn(),
    },
    ingredient: {
      findUnique: mockFindUnique,
    }
  }
}));

describe('stockService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getStockImports', () => {
    it('should return all stock imports ordered by importedAt desc', async () => {
      prisma.stockImport.findMany.mockResolvedValue([]);
      await stockService.getStockImports();
      expect(prisma.stockImport.findMany).toHaveBeenCalled();
    });
  });

  describe('createStockImport', () => {
    it('should successfully import stock and increment currentStock', async () => {
      mockFindUnique.mockResolvedValue({ id: 1, name: 'Sữa tươi', currentStock: 10, deletedAt: null });

      const data = {
        ingredientId: 1,
        quantity: 5,
        costPerUnit: 15000,
        supplier: 'NCC A'
      };

      const result = await stockService.createStockImport(2, data); // user ID 2
      expect(result.quantity).toBe(5);
      expect(prisma.$transaction).toHaveBeenCalled();
    });

    it('should throw 404 if ingredient not found or soft-deleted', async () => {
      mockFindUnique.mockResolvedValue(null);

      const data = { ingredientId: 999, quantity: 5, costPerUnit: 15000 };
      await expect(stockService.createStockImport(2, data))
        .rejects.toMatchObject({ status: 404, message: 'Nguyên liệu không tồn tại.' });
    });
  });

  describe('createStockAdjustment', () => {
    it('should adjust stock successfully with positive delta', async () => {
      mockFindUnique.mockResolvedValue({ id: 1, name: 'Sữa tươi', currentStock: 10, deletedAt: null });

      const data = {
        ingredientId: 1,
        delta: 5,
        reason: 'Kiểm kê phát hiện hàng thừa'
      };

      const result = await stockService.createStockAdjustment(2, data);
      expect(result.delta).toBe(5);
      expect(prisma.$transaction).toHaveBeenCalled();
    });

    it('should adjust stock successfully with negative delta', async () => {
      mockFindUnique.mockResolvedValue({ id: 1, name: 'Sữa tươi', currentStock: 10, deletedAt: null });
      mockUpdateManyIngredient.mockResolvedValue({ count: 1 });

      const data = {
        ingredientId: 1,
        delta: -5,
        reason: 'Hao hụt tự nhiên do bốc hơi'
      };

      const result = await stockService.createStockAdjustment(2, data);
      expect(result.delta).toBe(-5);
      expect(prisma.$transaction).toHaveBeenCalled();
    });

    it('should throw 400 if adjustment causes negative currentStock', async () => {
      mockFindUnique.mockResolvedValue({ id: 1, name: 'Sữa tươi', currentStock: 4, deletedAt: null });
      mockUpdateManyIngredient.mockResolvedValueOnce({ count: 0 });

      const data = {
        ingredientId: 1,
        delta: -5,
        reason: 'Hủy hàng hỏng nhiều quá'
      };

      await expect(stockService.createStockAdjustment(2, data))
        .rejects.toMatchObject({
          status: 400,
          message: 'Không đủ tồn kho để điều chỉnh giảm.'
        });
    });
  });
});
