import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as ingredientService from '../src/services/ingredientService.js';
import prisma from '../src/config/prisma.js';

vi.mock('../src/config/prisma.js', () => ({
  default: {
    ingredient: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      count: vi.fn(),
    },
    productIngredient: {
      count: vi.fn(),
    }
  }
}));

describe('ingredientService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getIngredients', () => {
    it('should return active ingredients ordered by createdAt desc', async () => {
      const mockIngredients = [{ id: 1, name: 'Sữa tươi', deletedAt: null }];
      prisma.ingredient.findMany.mockResolvedValue(mockIngredients);

      const result = await ingredientService.getIngredients();
      expect(result).toEqual(mockIngredients);
      expect(prisma.ingredient.findMany).toHaveBeenCalledWith({
        where: { deletedAt: null },
        orderBy: { createdAt: 'desc' }
      });
    });
  });

  describe('getLowStockIngredients', () => {
    it('should return ingredients where currentStock is below minStock', async () => {
      const mockLowStock = [{ id: 1, name: 'Sữa tươi', currentStock: 2, minStock: 5, deletedAt: null }];
      prisma.ingredient.findMany.mockResolvedValue(mockLowStock);

      const result = await ingredientService.getLowStockIngredients();
      expect(result).toEqual(mockLowStock);
      expect(prisma.ingredient.findMany).toHaveBeenCalledWith({
        where: { deletedAt: null }
      });
    });
  });

  describe('createIngredient', () => {
    it('should create an ingredient successfully', async () => {
      const data = { name: 'Sữa tươi', unit: 'Hộp', minStock: 5, costPerUnit: 15000 };
      const mockCreated = { id: 1, ...data, currentStock: 0, deletedAt: null };
      prisma.ingredient.create.mockResolvedValue(mockCreated);

      const result = await ingredientService.createIngredient(data);
      expect(result).toEqual(mockCreated);
    });
  });

  describe('deleteIngredient', () => {
    it('should throw 400 if ingredient is used in any active product recipes', async () => {
      prisma.ingredient.findUnique.mockResolvedValue({ id: 1, name: 'Sữa tươi' });
      prisma.productIngredient.count.mockResolvedValue(2); // Used in 2 recipes

      await expect(ingredientService.deleteIngredient(1))
        .rejects.toEqual({
          status: 400,
          message: 'Không thể xóa nguyên liệu này vì vẫn còn sản phẩm đang sử dụng trong công thức. Vui lòng cập nhật công thức sản phẩm trước.'
        });

      expect(prisma.productIngredient.count).toHaveBeenCalledWith({
        where: {
          ingredientId: 1,
          product: {
            deletedAt: null,
            status: { not: 'DISCONTINUED' }
          }
        }
      });
    });

    it('should soft delete ingredient if not used in any recipes', async () => {
      prisma.ingredient.findUnique.mockResolvedValue({ id: 1, name: 'Sữa tươi', deletedAt: null });
      prisma.productIngredient.count.mockResolvedValue(0);
      prisma.ingredient.update.mockResolvedValue({ id: 1, name: 'Sữa tươi', deletedAt: new Date() });

      const result = await ingredientService.deleteIngredient(1);
      expect(result.message).toBe('Xóa nguyên liệu thành công.');
      expect(prisma.ingredient.update).toHaveBeenCalled();
    });
  });
});
