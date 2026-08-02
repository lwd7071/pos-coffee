import { beforeEach, describe, expect, it, vi } from 'vitest';

const inventoryProbe = vi.hoisted(() => ({
  order: null,
  recipeQueries: 0,
  stockUpdates: [],
  reset(itemCount) {
    this.order = {
      id: 88,
      orderCode: `ORD-QUERY-${itemCount}`,
      status: 'PENDING',
      total: 100000,
      tableId: null,
      couponId: null,
      customerId: 12,
      payments: [{ id: 900, status: 'PENDING', method: 'CASH' }],
      orderItems: Array.from({ length: itemCount }, (_, index) => ({
        productId: index + 1,
        quantity: 1,
      })),
    };
    this.recipeQueries = 0;
    this.stockUpdates = [];
  },
}));

vi.mock('../src/config/prisma.js', () => {
  const recipeFor = (productId) => ({
    id: productId,
    name: `Product ${productId}`,
    status: 'ACTIVE',
    deletedAt: null,
    productIngredients: [
      {
        ingredientId: 501,
        quantityUsed: 1,
        ingredient: {
          id: 501,
          name: 'Shared ingredient',
          unit: 'g',
          currentStock: 1000,
        },
      },
    ],
  });

  const snapshotOrder = () => ({
    ...inventoryProbe.order,
    payments: inventoryProbe.order.payments.map((payment) => ({ ...payment })),
    orderItems: inventoryProbe.order.orderItems.map((item) => ({ ...item })),
  });

  const tx = {
    order: {
      updateMany: vi.fn(async ({ data }) => {
        inventoryProbe.order.status = data.status;
        return { count: 1 };
      }),
      findUnique: vi.fn(async () => snapshotOrder()),
    },
    orderStatusHistory: {
      create: vi.fn(),
    },
    payment: {
      updateMany: vi.fn(async ({ data }) => {
        inventoryProbe.order.payments[0] = {
          ...inventoryProbe.order.payments[0],
          ...data,
        };
        return { count: 1 };
      }),
    },
    cashTransaction: {
      create: vi.fn(),
    },
    product: {
      findUnique: vi.fn(async ({ where }) => {
        inventoryProbe.recipeQueries += 1;
        return recipeFor(where.id);
      }),
      findMany: vi.fn(async ({ where }) => {
        inventoryProbe.recipeQueries += 1;
        return where.id.in.map(recipeFor);
      }),
    },
    ingredient: {
      updateMany: vi.fn(async ({ where, data }) => {
        inventoryProbe.stockUpdates.push({
          ingredientId: where.id,
          decrement: data.currentStock.decrement,
        });
        return { count: 1 };
      }),
      findUnique: vi.fn(),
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
      $transaction: vi.fn(async (callback) => callback(tx)),
    },
  };
});

import { transition } from '../src/services/orderIntake.js';

describe('Order inventory query budget', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const completeOrder = async (itemCount) => {
    inventoryProbe.reset(itemCount);
    await transition(88, 'COMPLETED', 5);
    return {
      recipeQueries: inventoryProbe.recipeQueries,
      stockUpdates: [...inventoryProbe.stockUpdates],
    };
  };

  it('loads every recipe once and aggregates shared ingredient demand in memory', async () => {
    const oneItem = await completeOrder(1);
    const twentyFiveItems = await completeOrder(25);

    expect(oneItem.recipeQueries).toBe(1);
    expect(twentyFiveItems.recipeQueries).toBe(1);
    expect(twentyFiveItems.stockUpdates).toEqual([
      { ingredientId: 501, decrement: 25 },
    ]);
  });
});
