import { beforeEach, describe, expect, it, vi } from 'vitest';

const couponRace = vi.hoisted(() => ({
  state: null,
  reset() {
    this.state = {
      coupon: {
        id: 15,
        code: 'LASTONE',
        active: true,
        usageLimit: 1,
        usedCount: 0,
        startDate: new Date('2026-01-01T00:00:00.000Z'),
        endDate: new Date('2027-01-01T00:00:00.000Z'),
        minOrderValue: 0,
        discountType: 'FIXED',
        discountValue: 10000,
        maxDiscount: null,
      },
      orderCount: 0,
      usageCount: 0,
    };
  },
}));

vi.mock('../src/config/prisma.js', () => {
  const tx = {
    coupon: {
      findFirst: vi.fn(async () => ({ ...couponRace.state.coupon })),
      update: vi.fn(async () => {
        couponRace.state.coupon.usedCount += 1;
      }),
      updateMany: vi.fn(async ({ where }) => {
        const coupon = couponRace.state.coupon;
        const hasCapacity =
          coupon.usageLimit === 0 || coupon.usedCount < coupon.usageLimit;
        if (coupon.id !== where.id || !coupon.active || !hasCapacity) {
          return { count: 0 };
        }
        coupon.usedCount += 1;
        return { count: 1 };
      }),
    },
    couponUsage: {
      findFirst: vi.fn(async () => null),
      create: vi.fn(async () => {
        couponRace.state.usageCount += 1;
      }),
    },
    order: {
      create: vi.fn(async ({ data }) => {
        couponRace.state.orderCount += 1;
        return {
          id: couponRace.state.orderCount,
          orderCode: data.orderCode,
          status: data.status,
          ...data,
        };
      }),
    },
    orderItem: {
      createMany: vi.fn(),
    },
    orderStatusHistory: {
      create: vi.fn(),
    },
    payment: {
      create: vi.fn(async ({ data }) => ({ id: 1, ...data })),
    },
    address: {
      findFirst: vi.fn(),
    },
    table: {
      findUnique: vi.fn(),
      updateMany: vi.fn(),
    },
  };

  return {
    default: {
      product: {
        findMany: vi.fn(async () => [
          { id: 8, name: 'Coffee', price: 50000, status: 'ACTIVE' },
        ]),
      },
      $transaction: vi.fn(async (callback) => callback(tx)),
    },
  };
});

import { create } from '../src/services/orderIntake.js';

describe('Coupon concurrency', () => {
  beforeEach(() => {
    couponRace.reset();
  });

  it('allows exactly one winner for the final global coupon usage', async () => {
    const attempts = await Promise.allSettled(
      Array.from({ length: 20 }, (_, index) =>
        create(
          { id: 100 + index, roles: ['USER'] },
          {
            orderType: 'ONLINE',
            fulfillmentType: 'TAKEAWAY',
            paymentMethod: 'CASH',
            couponCode: 'LASTONE',
            items: [{ productId: 8, quantity: 1 }],
          }
        )
      )
    );

    expect(attempts.filter(({ status }) => status === 'fulfilled')).toHaveLength(1);
    expect(couponRace.state.coupon.usedCount).toBe(1);
    expect(couponRace.state.orderCount).toBe(1);
    expect(couponRace.state.usageCount).toBe(1);
  });
});
