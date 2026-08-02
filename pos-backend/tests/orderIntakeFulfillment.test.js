import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  const tx = {
    address: {
      findFirst: vi.fn(),
    },
    coupon: {
      findFirst: vi.fn(),
    },
    order: {
      create: vi.fn(),
    },
    orderItem: {
      createMany: vi.fn(),
    },
    orderStatusHistory: {
      create: vi.fn(),
    },
    payment: {
      create: vi.fn(),
    },
  };

  return {
    tx,
    productFindMany: vi.fn(),
    transaction: vi.fn((callback) => callback(tx)),
  };
});

vi.mock('../src/config/prisma.js', () => ({
  default: {
    product: {
      findMany: mocks.productFindMany,
    },
    $transaction: mocks.transaction,
  },
}));

import { create } from '../src/services/orderIntake.js';

describe('create Order fulfillment persistence', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.productFindMany.mockResolvedValue([
      { id: 1, name: 'Espresso', price: 30000, status: 'ACTIVE' },
    ]);
    mocks.tx.address.findFirst.mockResolvedValue({ id: 8, userId: 10 });
    mocks.tx.coupon.findFirst.mockResolvedValue(null);
    mocks.tx.order.create.mockImplementation(async ({ data }) => ({
      id: 99,
      ...data,
    }));
    mocks.tx.payment.create.mockResolvedValue({ id: 1 });
  });

  it('persists DELIVERY and the owned address for a USER ONLINE Order', async () => {
    const order = await create(
      { id: 10, roles: ['USER'] },
      {
        orderType: 'ONLINE',
        fulfillmentType: 'DELIVERY',
        addressId: 8,
        paymentMethod: 'CASH',
        items: [{ productId: 1, quantity: 1 }],
      }
    );

    expect(order).toMatchObject({
      customerId: 10,
      orderType: 'ONLINE',
      fulfillmentType: 'DELIVERY',
      addressId: 8,
      tableId: null,
      subtotal: 30000,
      total: 30000,
    });
  });
  it('persists TAKEAWAY without address or table', async () => {
    const order = await create(
      { id: 10, roles: ['USER'] },
      {
        orderType: 'ONLINE',
        fulfillmentType: 'TAKEAWAY',
        paymentMethod: 'CASH',
        items: [{ productId: 1, quantity: 1 }],
      }
    );

    expect(order).toMatchObject({
      customerId: 10,
      fulfillmentType: 'TAKEAWAY',
      addressId: null,
      tableId: null,
    });
    expect(mocks.tx.address.findFirst).not.toHaveBeenCalled();
  });

  it('rejects a DELIVERY address that does not belong to the USER', async () => {
    mocks.tx.address.findFirst.mockResolvedValue(null);

    await expect(
      create(
        { id: 10, roles: ['USER'] },
        {
          orderType: 'ONLINE',
          fulfillmentType: 'DELIVERY',
          addressId: 999,
          paymentMethod: 'CASH',
          items: [{ productId: 1, quantity: 1 }],
        }
      )
    ).rejects.toMatchObject({
      status: 400,
      message: 'Địa chỉ giao hàng không hợp lệ hoặc không phải của bạn.',
    });
  });
});
