import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/config/prisma.js', () => ({
  default: {
    order: {
      findMany: vi.fn(),
      count: vi.fn(),
    },
    $transaction: vi.fn(async (operations) => Promise.all(operations)),
  },
}));

import prisma from '../src/config/prisma.js';
import { getOrders } from '../src/services/orderQueryService.js';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('customer order review projection', () => {
  it('loads the minimal review projection in the order list query without a follow-up query', async () => {
    const projectedReview = {
      id: 4,
      rating: 'SATISFIED',
      comment: 'Ngon lắm',
      createdAt: new Date('2026-08-02T03:00:00.000Z'),
    };
    prisma.order.findMany.mockResolvedValue([{ id: 12, review: projectedReview }]);
    prisma.order.count.mockResolvedValue(1);

    const result = await getOrders({}, { skip: 0, limit: 10 }, { id: 41, roles: ['USER'] });

    expect(result.orders).toEqual([{ id: 12, review: projectedReview }]);
    expect(prisma.order.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        include: expect.objectContaining({
          review: {
            select: {
              id: true,
              rating: true,
              comment: true,
              createdAt: true,
            },
          },
        }),
      })
    );
    expect(prisma.order.findMany).toHaveBeenCalledTimes(1);
    expect(prisma.order.count).toHaveBeenCalledTimes(1);
  });
});