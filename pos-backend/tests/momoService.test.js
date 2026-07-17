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

  describe('processQuickPay', () => {
    it('should create QuickPay transaction and complete payment if success', async () => {
      const order = { orderCode: 'ORD-124' };
      const payment = { id: 2, amount: 60000 };
      const paymentCode = '1234567890'; // Scanned from MoMo app

      // Mock fetch to simulate successful quick pay
      global.fetch = vi.fn().mockResolvedValue({
        json: () => Promise.resolve({ resultCode: 0, message: 'Success' })
      });

      // Mock completeMoMoPayment
      const paymentService = await import('../src/services/paymentService.js');
      vi.spyOn(paymentService, 'completeMoMoPayment').mockResolvedValue();

      await momoService.processQuickPay(order, payment, paymentCode);

      expect(global.fetch).toHaveBeenCalled();
      expect(prisma.paymentTransaction.create).toHaveBeenCalled();
      expect(paymentService.completeMoMoPayment).toHaveBeenCalled();
    });
    
    it('should not complete payment if QuickPay fails', async () => {
      const order = { orderCode: 'ORD-125' };
      const payment = { id: 3, amount: 70000 };
      const paymentCode = '1234567890';

      global.fetch = vi.fn().mockResolvedValue({
        json: () => Promise.resolve({ resultCode: 1006, message: 'Insufficient funds' })
      });

      const paymentService = await import('../src/services/paymentService.js');
      vi.spyOn(paymentService, 'completeMoMoPayment').mockResolvedValue();

      await expect(momoService.processQuickPay(order, payment, paymentCode))
        .rejects.toThrow('Insufficient funds');
      
      expect(paymentService.completeMoMoPayment).not.toHaveBeenCalled();
    });
  });
});
