import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as orderIntake from '../src/services/orderIntake.js';
import prisma from '../src/config/prisma.js';

const { mockFindPaymentAccount, mockCreatePayment, mockCompletePayment, mockCreateCashTransaction } = vi.hoisted(() => ({
  mockFindPaymentAccount: vi.fn(),
  mockCreatePayment: vi.fn(async args => ({ id: 1, ...args.data })),
  mockCompletePayment: vi.fn(async () => ({ count: 1 })),
  mockCreateCashTransaction: vi.fn(),
}));

vi.mock('../src/config/prisma.js', () => ({
  default: {
    $transaction: vi.fn(async (callback) => {
      return callback({
        table: {
          findUnique: vi.fn().mockResolvedValue({ id: 1, tableName: 'Bàn 1', status: 'AVAILABLE' }),
          update: vi.fn(),
          updateMany: vi.fn().mockResolvedValue({ count: 1 }),
        },
        address: {
          findFirst: vi.fn().mockResolvedValue({ id: 1, userId: 1 }),
        },
        order: {
          create: vi.fn(async (args) => ({ id: 1, orderCode: 'ORD-123', total: args.data.total, status: 'PENDING', ...args.data })),
          update: vi.fn(async (args) => ({ id: 1, ...args.data })),
          updateMany: vi.fn(async () => ({ count: 1 })),
          findUnique: vi.fn(async () => ({ id: 1, status: 'PROCESSING', payments: [], orderItems: [] })),
        },
        orderItem: {
          createMany: vi.fn(),
        },
        orderStatusHistory: {
          create: vi.fn(),
        },
        paymentAccount: {
          findUnique: mockFindPaymentAccount,
        },
        payment: {
          create: mockCreatePayment,
          update: vi.fn(),
          updateMany: mockCompletePayment,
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
          create: mockCreateCashTransaction,
        },
        product: {
          findMany: vi.fn(async ({ where }) => where.id.in.map((id) => ({
            id,
            name: 'Espresso',
            status: 'ACTIVE',
            productIngredients: [
              {
                ingredientId: 1,
                quantityUsed: 10,
                ingredient: { id: 1, name: 'Cà phê', unit: 'g', currentStock: 100 }
              }
            ]
          })))
        },
        productIngredient: {
          findMany: vi.fn().mockResolvedValue([]),
        },
        ingredient: {
          update: vi.fn(),
          updateMany: vi.fn().mockResolvedValue({ count: 1 }),
          findUnique: vi.fn(async () => ({ id: 1, name: 'Cà phê', currentStock: 100, unit: 'g' })),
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

describe('Order intake Module', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFindPaymentAccount.mockResolvedValue({ id: 12, type: 'BANKING', isActive: true, qrImageUrl: '/qr/bank.png' });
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
        paymentMethod: 'BANKING',
        paymentAccountId: 12,
        items: [
          { productId: 1, quantity: 2 },
          { productId: 2, quantity: 1 }
        ]
      };

      const result = await orderIntake.create(mockStaff, orderData);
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

      await expect(orderIntake.create(mockStaff, orderData))
        .rejects.toMatchObject({ status: 400, message: 'Sản phẩm "Espresso" đã ngưng hoạt động hoặc hết hàng.' });
    });

    it('binds a MOMO Order to the selected active static QR account', async () => {
      prisma.product.findMany.mockResolvedValue([{ id: 1, name: 'Espresso', price: 30000, status: 'ACTIVE' }]);
      mockFindPaymentAccount.mockResolvedValue({ id: 12, type: 'MOMO', isActive: true, qrImageUrl: '/qr/momo.png' });

      await orderIntake.create(mockUser, {
        orderType: 'ONLINE',
        fulfillmentType: 'TAKEAWAY',
        paymentMethod: 'MOMO',
        paymentAccountId: 12,
        items: [{ productId: 1, quantity: 1 }]
      });

      expect(mockCreatePayment).toHaveBeenCalledWith({ data: expect.objectContaining({ method: 'MOMO', paymentAccountId: 12 }) });
    });

    it('explains that CASH cannot be bound to a static QR account', async () => {
      prisma.product.findMany.mockResolvedValue([{ id: 1, name: 'Espresso', price: 30000, status: 'ACTIVE' }]);
      await expect(orderIntake.create(mockUser, { orderType: 'ONLINE', fulfillmentType: 'TAKEAWAY', paymentMethod: 'CASH', paymentAccountId: 12, items: [{ productId: 1, quantity: 1 }] })).rejects.toMatchObject({ status: 400, message: 'Thanh toán CASH không được gắn tài khoản QR.' });
    });
    it('explains when a selected QR account is unavailable', async () => {
      prisma.product.findMany.mockResolvedValue([{ id: 1, name: 'Espresso', price: 30000, status: 'ACTIVE' }]);
      mockFindPaymentAccount.mockResolvedValue(null);
      await expect(orderIntake.create(mockUser, { orderType: 'ONLINE', fulfillmentType: 'TAKEAWAY', paymentMethod: 'MOMO', paymentAccountId: 12, items: [{ productId: 1, quantity: 1 }] })).rejects.toMatchObject({ status: 400, message: 'Tài khoản nhận tiền không tồn tại, chưa active hoặc chưa có QR.' });
    });
    it('rejects a QR account whose type does not match the selected method', async () => {
      prisma.product.findMany.mockResolvedValue([{ id: 1, name: 'Espresso', price: 30000, status: 'ACTIVE' }]);
      mockFindPaymentAccount.mockResolvedValue({ id: 12, type: 'BANKING', isActive: true, qrImageUrl: '/qr/bank.png' });

      await expect(orderIntake.create(mockUser, {
        orderType: 'ONLINE',
        fulfillmentType: 'TAKEAWAY',
        paymentMethod: 'VNPAY',
        paymentAccountId: 12,
        items: [{ productId: 1, quantity: 1 }]
      })).rejects.toMatchObject({
        status: 400,
        message: 'Tài khoản nhận tiền không khớp phương thức thanh toán đã chọn.'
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

      const result = await orderIntake.create(mockStaff, orderData);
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

      const result = await orderIntake.transition(1, 'PROCESSING', 1);
      expect(result.status).toBe('PROCESSING');
      expect(prisma.$transaction).toHaveBeenCalled();
    });

    it.each(['MOMO', 'VNPAY'])('manually completes a %s QR payment through the shared transition', async (method) => {
      prisma.order.findUnique.mockResolvedValue({
        id: 1, orderCode: 'ORD-1', status: 'PENDING', total: 50000,
        payments: [{ id: 9, status: 'PENDING', method }], orderItems: []
      });

      await orderIntake.transition(1, 'COMPLETED', 2);

      expect(mockCompletePayment).toHaveBeenCalledWith(expect.objectContaining({
        where: { id: 9, status: 'PENDING' },
        data: expect.objectContaining({ status: 'COMPLETED' }),
      }));
      expect(mockCreateCashTransaction).toHaveBeenCalledWith({ data: expect.objectContaining({ paymentMethod: method, orderId: 1 }) });
    });

    it('should throw 400 if order is already COMPLETED', async () => {
      prisma.order.findUnique.mockResolvedValue({
        id: 1,
        status: 'COMPLETED',
        payments: [],
        orderItems: []
      });

      await expect(orderIntake.transition(1, 'PROCESSING', 1))
        .rejects.toMatchObject({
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

      await expect(orderIntake.transition(1, 'PROCESSING', 1))
        .rejects.toMatchObject({
          status: 400,
          message: 'Đơn hàng đã bị hủy, không thể thay đổi trạng thái.'
        });
    });
  });
});
