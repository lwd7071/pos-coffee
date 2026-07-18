import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as orderService from '../src/services/orderService.js';
import prisma from '../src/config/prisma.js';

vi.mock('../src/config/prisma.js', () => ({
  default: {
    $transaction: vi.fn(async (callback) => {
      return callback({
        table: {
          findUnique: vi.fn().mockResolvedValue({ id: 1, tableName: 'Bàn 1', status: 'AVAILABLE' }),
          update: vi.fn(),
        },
        address: {
          findFirst: vi.fn().mockResolvedValue({ id: 1, userId: 1 }),
        },
        order: {
          create: vi.fn(async (args) => ({ id: 1, orderCode: 'ORD-123', total: args.data.total, status: 'PENDING', ...args.data })),
          update: vi.fn(async (args) => ({ id: 1, ...args.data })),
        },
        orderItem: {
          createMany: vi.fn(),
        },
        orderStatusHistory: {
          create: vi.fn(),
        },
        payment: {
          create: vi.fn(async (args) => ({ id: 1, ...args.data })),
          update: vi.fn(),
        },
        coupon: {
          findFirst: vi.fn().mockResolvedValue(null),
          update: vi.fn(),
        },
        couponUsage: {
          create: vi.fn(),
          delete: vi.fn(),
          findFirst: vi.fn().mockResolvedValue({ id: 1 }),
        },
        cashTransaction: {
          create: vi.fn(),
        },
        productIngredient: {
          findMany: vi.fn().mockResolvedValue([]),
        },
        ingredient: {
          update: vi.fn(),
        }
      });
    }),
    product: {
      findMany: vi.fn(),
    },
    order: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
    }
  }
}));

const mockUser = { id: 1, roles: ['USER'] };
const mockStaff = { id: 2, roles: ['STAFF'] };

describe('orderService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('createOrder', () => {
    it('should create order successfully for IN_STORE with AVAILABLE table', async () => {
      const mockProducts = [
        { id: 1, name: 'Espresso', price: 30000, status: 'ACTIVE' },
        { id: 2, name: 'Croissant', price: 25000, status: 'ACTIVE' }
      ];
      prisma.product.findMany.mockResolvedValue(mockProducts);

      const orderData = {
        orderType: 'IN_STORE',
        tableId: 1,
        paymentMethod: 'MOMO',
        items: [
          { productId: 1, quantity: 2 },
          { productId: 2, quantity: 1 }
        ]
      };

      const result = await orderService.createOrder(mockUser, orderData);
      expect(result.subtotal).toBe(85000);
      expect(result.total).toBe(85000);
      expect(prisma.$transaction).toHaveBeenCalled();
    });

    it('should throw 400 if product is INACTIVE/OUT_OF_STOCK', async () => {
      prisma.product.findMany.mockResolvedValue([
        { id: 1, name: 'Espresso', price: 30000, status: 'OUT_OF_STOCK' }
      ]);

      const orderData = {
        orderType: 'IN_STORE',
        paymentMethod: 'CASH',
        items: [{ productId: 1, quantity: 1 }]
      };

      await expect(orderService.createOrder(mockUser, orderData))
        .rejects.toEqual({ status: 400, message: 'Sản phẩm "Espresso" đã ngưng hoạt động hoặc hết hàng.' });
    });

    it('should throw 400 for invalid orderType + paymentMethod combo', async () => {
      const orderData = {
        orderType: 'ONLINE',
        paymentMethod: 'BANKING',
        items: [{ productId: 1, quantity: 1 }]
      };

      await expect(orderService.createOrder(mockUser, orderData))
        .rejects.toEqual({
          status: 400,
          message: 'Phương thức thanh toán "BANKING" không hợp lệ cho loại đơn hàng "ONLINE".'
        });
    });

    it('should resolve staffId correctly when staff creates order', async () => {
      prisma.product.findMany.mockResolvedValue([
        { id: 1, name: 'Espresso', price: 30000, status: 'ACTIVE' }
      ]);

      const orderData = {
        orderType: 'IN_STORE',
        paymentMethod: 'CASH',
        customerId: 5,
        items: [{ productId: 1, quantity: 1 }]
      };

      const result = await orderService.createOrder(mockStaff, orderData);
      expect(result.staffId).toBe(2);    // staffId = mockStaff.id
      expect(result.customerId).toBe(5); // userId = customerId from body
    });
  });

  describe('updateOrderStatus', () => {
    it('should update status and record history', async () => {
      prisma.order.findUnique.mockResolvedValue({
        id: 1,
        orderCode: 'ORD-1',
        status: 'PENDING',
        total: 50000,
        payments: [{ id: 1, status: 'PENDING', method: 'MOMO' }],
        orderItems: []
      });

      const result = await orderService.updateOrderStatus(1, 'PROCESSING', 1);
      expect(result.status).toBe('PROCESSING');
      expect(prisma.$transaction).toHaveBeenCalled();
    });

    it('should throw 400 if order is already COMPLETED', async () => {
      prisma.order.findUnique.mockResolvedValue({
        id: 1,
        status: 'COMPLETED',
        payments: [],
        orderItems: []
      });

      await expect(orderService.updateOrderStatus(1, 'PROCESSING', 1))
        .rejects.toEqual({
          status: 400,
          message: 'Đơn hàng đã hoàn thành, không thể thay đổi trạng thái.'
        });
    });

    it('should throw 400 if order is already CANCELLED', async () => {
      prisma.order.findUnique.mockResolvedValue({
        id: 1,
        status: 'CANCELLED',
        payments: [],
        orderItems: []
      });

      await expect(orderService.updateOrderStatus(1, 'PROCESSING', 1))
        .rejects.toEqual({
          status: 400,
          message: 'Đơn hàng đã bị hủy, không thể thay đổi trạng thái.'
        });
    });
  });
});
