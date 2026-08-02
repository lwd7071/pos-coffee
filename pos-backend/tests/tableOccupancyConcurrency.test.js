import { beforeEach, describe, expect, it, vi } from 'vitest';

const occupancyRace = vi.hoisted(() => ({
  state: null,
  reset() {
    this.state = {
      tableStatus: 'AVAILABLE',
      orderCount: 0,
    };
  },
}));

vi.mock('../src/config/prisma.js', () => {
  const tx = {
    coupon: {
      findFirst: vi.fn(async () => null),
    },
    table: {
      findUnique: vi.fn(async () => ({
        id: 12,
        tableName: 'Shared Table',
        status: occupancyRace.state.tableStatus,
      })),
      updateMany: vi.fn(async ({ where, data }) => {
        if (!where.status.in.includes(occupancyRace.state.tableStatus)) {
          return { count: 0 };
        }
        occupancyRace.state.tableStatus = data.status;
        return { count: 1 };
      }),
    },
    order: {
      create: vi.fn(async ({ data }) => {
        occupancyRace.state.orderCount += 1;
        return { id: occupancyRace.state.orderCount, ...data };
      }),
    },
    orderItem: {
      createMany: vi.fn(),
    },
    orderStatusHistory: {
      create: vi.fn(),
    },
    paymentAccount: {
      findUnique: vi.fn(async () => ({ id: 33, type: 'BANKING', isActive: true, qrImageUrl: '/qr/bank.png' })),
    },
    payment: {
      create: vi.fn(async ({ data }) => ({ id: 1, ...data })),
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

describe('Table occupancy concurrency', () => {
  beforeEach(() => {
    occupancyRace.reset();
  });

  it('allows exactly one Order to occupy the same AVAILABLE Table', async () => {
    const attempts = await Promise.allSettled(
      Array.from({ length: 20 }, (_, index) =>
        create(
          { id: 200 + index, roles: ['STAFF'] },
          {
            orderType: 'IN_STORE',
            tableId: 12,
            paymentMethod: 'BANKING',
            paymentAccountId: 33,
            items: [{ productId: 8, quantity: 1 }],
          }
        )
      )
    );

    expect(attempts.filter(({ status }) => status === 'fulfilled')).toHaveLength(1);
    expect(occupancyRace.state.tableStatus).toBe('OCCUPIED');
    expect(occupancyRace.state.orderCount).toBe(1);
  });
});
