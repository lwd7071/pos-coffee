import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as momoService from '../src/services/momoService.js';
import prisma from '../src/config/prisma.js';

vi.mock('../src/config/prisma.js', () => ({
  default: {
    paymentTransaction: {
      create: vi.fn(),
    }
  }
}));

describe('momoService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.MOMO_PARTNER_CODE = 'MOMO';
    process.env.MOMO_ACCESS_KEY = 'ACCESS';
    process.env.MOMO_SECRET_KEY = 'SECRET';
    process.env.MOMO_API_URL = 'http://localhost';
  });

  describe('createAioPayment', () => {
    it('should create an outbound transaction and return payUrl', async () => {
      const order = { orderCode: 'ORD-123' };
      const payment = { id: 1, amount: 50000 };
      
      // Mock fetch
      global.fetch = vi.fn().mockResolvedValue({
        json: () => Promise.resolve({ resultCode: 0, payUrl: 'http://pay.momo.vn/123' })
      });

      const payUrl = await momoService.createAioPayment(order, payment);
      
      expect(payUrl).toBe('http://pay.momo.vn/123');
      expect(prisma.paymentTransaction.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            paymentId: 1,
            direction: 'OUTBOUND',
            resultCode: 0,
            endpoint: '/create'
          })
        })
      );
    });
  });
});
