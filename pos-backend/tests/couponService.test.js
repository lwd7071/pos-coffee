import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as couponService from '../src/services/couponService.js';
import prisma from '../src/config/prisma.js';

vi.mock('../src/config/prisma.js', () => ({
  default: {
    coupon: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    couponUsage: {
      findFirst: vi.fn(),
    },
    order: {
      count: vi.fn(),
    }
  }
}));

describe('couponService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('validateCoupon', () => {
    const mockActiveCoupon = {
      id: 1,
      code: 'PROMO10',
      discountType: 'PERCENTAGE',
      discountValue: 10,
      minOrderValue: 50000,
      maxDiscount: 20000,
      usageLimit: 100,
      usedCount: 5,
      startDate: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // Yesterday
      endDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),   // Tomorrow
      active: true
    };

    it('should validate and calculate percentage discount correctly with cap', async () => {
      prisma.coupon.findFirst.mockResolvedValue(mockActiveCoupon);
      prisma.couponUsage.findFirst.mockResolvedValue(null);

      // 10% of 150,000 is 15,000 (below 20,000 cap)
      const result = await couponService.validateCoupon('PROMO10', 1, 150000);
      expect(result.discountAmount).toBe(15000);

      // 10% of 300,000 is 30,000 (above 20,000 cap -> should cap at 20,000)
      const resultCapped = await couponService.validateCoupon('PROMO10', 1, 300000);
      expect(resultCapped.discountAmount).toBe(20000);
    });

    it('should validate and calculate fixed discount correctly', async () => {
      const mockFixedCoupon = {
        ...mockActiveCoupon,
        discountType: 'FIXED',
        discountValue: 30000
      };
      prisma.coupon.findFirst.mockResolvedValue(mockFixedCoupon);
      prisma.couponUsage.findFirst.mockResolvedValue(null);

      const result = await couponService.validateCoupon('PROMO10', 1, 100000);
      expect(result.discountAmount).toBe(30000);
    });

    it('should throw 404 if coupon not found', async () => {
      prisma.coupon.findFirst.mockResolvedValue(null);

      await expect(couponService.validateCoupon('INVALID', 1, 100000))
        .rejects.toMatchObject({ status: 404, message: 'Mã giảm giá không tồn tại.' });
    });

    it('should throw 400 if coupon is not active', async () => {
      prisma.coupon.findFirst.mockResolvedValue({ ...mockActiveCoupon, active: false });

      await expect(couponService.validateCoupon('PROMO10', 1, 100000))
        .rejects.toMatchObject({ status: 400, message: 'Mã giảm giá đã ngưng hoạt động.' });
    });

    it('should throw 400 if expired', async () => {
      prisma.coupon.findFirst.mockResolvedValue({
        ...mockActiveCoupon,
        endDate: new Date(Date.now() - 60 * 60 * 1000).toISOString() // 1 hour ago
      });

      await expect(couponService.validateCoupon('PROMO10', 1, 100000))
        .rejects.toMatchObject({ status: 400, message: 'Mã giảm giá đã hết hạn sử dụng.' });
    });

    it('should throw 400 if subtotal is below minOrderValue', async () => {
      prisma.coupon.findFirst.mockResolvedValue(mockActiveCoupon);

      await expect(couponService.validateCoupon('PROMO10', 1, 40000))
        .rejects.toMatchObject({
          status: 400,
          message: 'Giá trị đơn hàng chưa đạt mức tối thiểu 50.000đ để sử dụng mã này.'
        });
    });

    it('should throw 400 if global usage limit reached', async () => {
      prisma.coupon.findFirst.mockResolvedValue({
        ...mockActiveCoupon,
        usageLimit: 10,
        usedCount: 10
      });

      await expect(couponService.validateCoupon('PROMO10', 1, 100000))
        .rejects.toMatchObject({ status: 400, message: 'Mã giảm giá đã hết lượt sử dụng trên hệ thống.' });
    });

    it('should throw 400 if user has already used the coupon', async () => {
      prisma.coupon.findFirst.mockResolvedValue(mockActiveCoupon);
      prisma.couponUsage.findFirst.mockResolvedValue({ id: 1 }); // User already has a usage row

      await expect(couponService.validateCoupon('PROMO10', 1, 100000))
        .rejects.toMatchObject({ status: 400, message: 'Bạn đã sử dụng mã giảm giá này cho một đơn hàng trước đó.' });
    });
  });

  describe('deleteCoupon', () => {
    it('should throw 400 if coupon is used by active orders', async () => {
      prisma.coupon.findUnique.mockResolvedValue({ id: 1, code: 'PROMO10' });
      prisma.order.count.mockResolvedValue(2);

      await expect(couponService.deleteCoupon(1))
        .rejects.toMatchObject({
          status: 400,
          message: 'Không thể xóa mã giảm giá này vì vẫn còn đơn hàng chưa hoàn thành đang sử dụng.'
        });
    });

    it('should allow deletion if no active orders use the coupon', async () => {
      prisma.coupon.findUnique.mockResolvedValue({ id: 1, code: 'PROMO10' });
      prisma.order.count.mockResolvedValue(0);
      prisma.coupon.delete.mockResolvedValue({ id: 1 });

      const result = await couponService.deleteCoupon(1);
      expect(result.id).toBe(1);
    });
  });
});
