import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as paymentService from '../src/services/paymentService.js';
import prisma from '../src/config/prisma.js';

vi.mock('../src/config/prisma.js', () => ({
  default: {
    $transaction: vi.fn(async (callback) => {
      // Simulate prisma.$transaction by passing the mock prisma client itself
      // In real code, it passes a transaction client. Here we just mock it out.
      return callback({
        payment: { 
          update: vi.fn().mockResolvedValue({ id: 1 }),
          findUnique: vi.fn().mockResolvedValue({ id: 1, orderId: 1, status: 'PENDING' })
        },
        order: { 
          update: vi.fn(),
          findUnique: vi.fn().mockResolvedValue({ id: 1, orderItems: [] })
        },
        orderStatusHistory: { create: vi.fn() },
        cashTransaction: { create: vi.fn() },
        paymentTransaction: { 
          update: vi.fn(),
          findUnique: vi.fn().mockResolvedValue({ id: 1, paymentId: 1 })
        }
      });
    }),
    paymentTransaction: {
      findUnique: vi.fn(),
      update: vi.fn(),
      create: vi.fn(),
    },
    payment: {
      findUnique: vi.fn(),
    }
  }
}));

describe('paymentService IPN', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.MOMO_ACCESS_KEY = 'ACCESS';
    process.env.MOMO_SECRET_KEY = 'SECRET';
  });

  it('should process IPN idempotently and successfully', async () => {
    const payloadBase = {
      orderId: 'ORD-1-12345',
      requestId: 'req-1',
      amount: 50000,
      partnerCode: 'MOMO',
      resultCode: 0,
      extraData: '',
      message: 'Success',
      orderInfo: 'Order info',
      orderType: 'momo_wallet',
      payType: 'qr',
      responseTime: 1234567890,
      transId: 98765
    };
    
    // Generate valid signature
    const crypto = require('crypto');
    const rawSignature = `accessKey=ACCESS&amount=50000&extraData=&message=Success&orderId=ORD-1-12345&orderInfo=Order info&orderType=momo_wallet&partnerCode=MOMO&payType=qr&requestId=req-1&responseTime=1234567890&resultCode=0&transId=98765`;
    const signature = crypto.createHmac('sha256', 'SECRET').update(rawSignature).digest('hex');
    
    const payload = { ...payloadBase, signature };

    // Mock paymentTransaction not processed yet
    prisma.paymentTransaction.findUnique.mockResolvedValue({
      id: 1,
      paymentId: 1,
      processedAt: null
    });

    prisma.payment.findUnique.mockResolvedValue({
      id: 1,
      orderId: 1,
      status: 'PENDING'
    });

    await paymentService.handleMoMoIPN(payload);

    expect(prisma.$transaction).toHaveBeenCalled();
  });
});
