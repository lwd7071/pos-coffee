import { describe, expect, it } from 'vitest';
import { QR_PAYMENT_METHODS, getPaymentMethodMeta, isQrPaymentMethod } from './paymentMethods.js';

describe('payment method domain interface', () => {
  it('classifies all static QR methods without treating CASH as QR', () => {
    expect(QR_PAYMENT_METHODS).toEqual(['BANKING', 'MOMO', 'VNPAY']);
    expect(isQrPaymentMethod('BANKING')).toBe(true);
    expect(isQrPaymentMethod('MOMO')).toBe(true);
    expect(isQrPaymentMethod('VNPAY')).toBe(true);
    expect(isQrPaymentMethod('CASH')).toBe(false);
  });

  it('provides provider-aware receiver labels for bank and wallet QR methods', () => {
    expect(getPaymentMethodMeta('BANKING')).toMatchObject({
      recipientTypeLabel: 'Ngân hàng', accountNumberLabel: 'Số tài khoản', accountOwnerLabel: 'Chủ tài khoản',
    });
    for (const method of ['MOMO', 'VNPAY']) {
      expect(getPaymentMethodMeta(method)).toMatchObject({
        recipientTypeLabel: 'Ví điện tử', accountNumberLabel: 'Số điện thoại', accountOwnerLabel: 'Chủ ví',
      });
    }
  });

  it('provides stable labels for every supported method', () => {
    expect(getPaymentMethodMeta('BANKING').label).toContain('ng\u00e2n h\u00e0ng');
    expect(getPaymentMethodMeta('MOMO').label).toMatch(/MoMo/);
    expect(getPaymentMethodMeta('VNPAY').label).toMatch(/VNPay/);
    expect(getPaymentMethodMeta('CASH').label).toBe('Ti\u1ec1n m\u1eb7t');
  });
});
