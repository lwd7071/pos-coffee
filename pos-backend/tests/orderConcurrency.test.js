import { beforeEach, describe, expect, it, vi } from 'vitest';

const concurrency = vi.hoisted(() => ({
  state: null,
  reset() {
    this.state = {
      order: {
        id: 77,
        orderCode: 'ORD-RACE-77',
        status: 'PENDING',
        total: 125000,
        tableId: null,
        couponId: null,
        customerId: 41,
        payments: [{ id: 90, status: 'PENDING', method: 'BANKING' }],
        orderItems: [],
      },
      incomeCount: 0,
      historyCount: 0,
      paymentCompletionCount: 0,
      tableReleaseCount: 0,
      couponReleaseCount: 0,
      couponDecrementCount: 0,
      stockDeductionCount: 0,
      tableStatus: 'OCCUPIED',
      couponUsagePresent: true,
    };
  },
}));

vi.mock('../src/config/prisma.js', () => {
  const snapshotOrder = () => ({
    ...concurrency.state.order,
    payments: concurrency.state.order.payments.map((payment) => ({ ...payment })),
    orderItems: concurrency.state.order.orderItems.map((item) => ({ ...item })),
  });

  const tx = {
    order: {
      update: vi.fn(async ({ data }) => {
        concurrency.state.order.status = data.status;
        return snapshotOrder();
      }),
      updateMany: vi.fn(async ({ where, data }) => {
        if (concurrency.state.order.id !== where.id) return { count: 0 };
        const accepted = Array.isArray(where.status?.in)
          ? where.status.in.includes(concurrency.state.order.status)
          : concurrency.state.order.status === where.status;
        if (!accepted) return { count: 0 };
        concurrency.state.order.status = data.status;
        return { count: 1 };
      }),
      findUnique: vi.fn(async () => snapshotOrder()),
    },
    orderStatusHistory: {
      create: vi.fn(async () => {
        concurrency.state.historyCount += 1;
      }),
    },
    payment: {
      update: vi.fn(async ({ data }) => {
        concurrency.state.paymentCompletionCount += 1;
        concurrency.state.order.payments[0] = {
          ...concurrency.state.order.payments[0],
          ...data,
        };
      }),
      updateMany: vi.fn(async ({ where, data }) => {
        const payment = concurrency.state.order.payments[0];
        if (payment.id !== where.id || payment.status !== where.status) {
          return { count: 0 };
        }
        concurrency.state.paymentCompletionCount += 1;
        concurrency.state.order.payments[0] = { ...payment, ...data };
        return { count: 1 };
      }),
    },
    cashTransaction: {
      create: vi.fn(async () => {
        concurrency.state.incomeCount += 1;
      }),
    },
    product: {
      findMany: vi.fn(async ({ where }) => where.id.in.map((id) => ({
        id,
        name: 'Race product',
        status: 'ACTIVE',
        deletedAt: null,
        productIngredients: [
          {
            ingredientId: 501,
            quantityUsed: 2,
            ingredient: { id: 501, name: 'Beans', unit: 'g', currentStock: 1000 },
          },
        ],
      }))),
    },
    ingredient: {
      updateMany: vi.fn(async () => {
        concurrency.state.stockDeductionCount += 1;
        return { count: 1 };
      }),
      findUnique: vi.fn(),
    },
    table: {
      update: vi.fn(),
      updateMany: vi.fn(async ({ where, data }) => {
        if (concurrency.state.tableStatus !== where.status) return { count: 0 };
        concurrency.state.tableStatus = data.status;
        concurrency.state.tableReleaseCount += 1;
        return { count: 1 };
      }),
    },
    couponUsage: {
      findFirst: vi.fn(),
      delete: vi.fn(),
      deleteMany: vi.fn(async () => {
        if (!concurrency.state.couponUsagePresent) return { count: 0 };
        concurrency.state.couponUsagePresent = false;
        concurrency.state.couponReleaseCount += 1;
        return { count: 1 };
      }),
    },
    coupon: {
      update: vi.fn(),
      updateMany: vi.fn(async () => {
        concurrency.state.couponDecrementCount += 1;
        return { count: 1 };
      }),
    },
  };

  return {
    default: {
      order: {
        findUnique: vi.fn(async () => snapshotOrder()),
      },
      productIngredient: {
        findMany: vi.fn(async () => []),
      },
      ingredient: {
        findMany: vi.fn(async () => []),
      },
      table: {
        findUnique: vi.fn(),
      },
      $transaction: vi.fn(async (callback) => callback(tx)),
    },
  };
});

import { transition } from '../src/services/orderIntake.js';

describe('Order lifecycle concurrency', () => {
  beforeEach(() => {
    concurrency.reset();
  });

  it('makes concurrent COMPLETED retries idempotent with exactly one financial winner', async () => {
    concurrency.state.order.orderItems = [{ productId: 8, quantity: 2 }];

    const attempts = await Promise.allSettled(
      Array.from({ length: 20 }, () => transition(77, 'COMPLETED', 5))
    );

    expect(attempts.every(({ status }) => status === 'fulfilled')).toBe(true);
    expect(concurrency.state.order.status).toBe('COMPLETED');
    expect(concurrency.state.incomeCount).toBe(1);
    expect(concurrency.state.historyCount).toBe(1);
    expect(concurrency.state.paymentCompletionCount).toBe(1);
    expect(concurrency.state.stockDeductionCount).toBe(1);
  });

  it('makes concurrent CANCELLED retries release payment, coupon and table exactly once', async () => {
    concurrency.state.order.tableId = 12;
    concurrency.state.order.couponId = 3;

    const attempts = await Promise.allSettled(
      Array.from({ length: 20 }, () => transition(77, 'CANCELLED', 5))
    );

    expect(attempts.every(({ status }) => status === 'fulfilled')).toBe(true);
    expect(concurrency.state.order.status).toBe('CANCELLED');
    expect(concurrency.state.historyCount).toBe(1);
    expect(concurrency.state.paymentCompletionCount).toBe(1);
    expect(concurrency.state.tableReleaseCount).toBe(1);
    expect(concurrency.state.couponReleaseCount).toBe(1);
    expect(concurrency.state.couponDecrementCount).toBe(1);
  });
});
