import { describe, expect, it } from 'vitest';
import { productListQuerySchema } from '../src/validations/queryValidation.js';
import { updateCategorySchema } from '../src/validations/categoryValidation.js';
import { createOrderSchema } from '../src/validations/orderValidation.js';
import { createPaymentAccountSchema, updatePaymentAccountSchema } from '../src/validations/paymentAccountValidation.js';
import { createCashTransactionSchema } from '../src/validations/cashValidation.js';
import { cashSummaryQuerySchema, paymentAccountListQuerySchema, activePaymentAccountQuerySchema } from '../src/validations/queryValidation.js';

describe('shared request query schemas', () => {
  it('rejects invalid pagination and unknown product filters', () => {
    const result = productListQuerySchema.validate(
      { page: 0, unexpected: 'value' },
      { abortEarly: false }
    );

    expect(result.error).toBeTruthy();
    expect(result.error.details.map((detail) => detail.path.join('.'))).toEqual(
      expect.arrayContaining(['page', 'unexpected'])
    );
  });

  it('rejects empty update bodies', () => {
    const result = updateCategorySchema.validate({});
    expect(result.error?.details[0].type).toBe('object.min');
  });

  it('requires a paymentAccountId for static QR order methods', () => {
    const baseOrder = {
      orderType: 'ONLINE',
      fulfillmentType: 'TAKEAWAY',
      items: [{ productId: 1, quantity: 1 }],
    };

    expect(createOrderSchema.validate({ ...baseOrder, paymentMethod: 'CASH' }).error).toBeUndefined();
    for (const paymentMethod of ['BANKING', 'MOMO', 'VNPAY']) {
      expect(createOrderSchema.validate({ ...baseOrder, paymentMethod, paymentAccountId: 12 }).error).toBeUndefined();
      expect(createOrderSchema.validate({ ...baseOrder, paymentMethod }).error).toBeTruthy();
    }
    expect(createOrderSchema.validate({ ...baseOrder, paymentMethod: 'CASH', paymentAccountId: 12 }).error).toBeTruthy();
  });

  it('explains when a cash transaction payment method is missing', () => {
    const result = createCashTransactionSchema.validate({ type: 'INCOME', amount: 1, description: 'Static QR receipt' });
    expect(result.error?.details[0].message).toBe('Phương thức thanh toán không được để trống.');
  });
  it('lists the supported cash transaction payment methods', () => {
    const result = createCashTransactionSchema.validate({ type: 'INCOME', paymentMethod: 'CARD', amount: 1, description: 'Unsupported card receipt' });
    expect(result.error?.details[0].message).toBe('Phương thức thanh toán phải là CASH, BANKING, MOMO hoặc VNPAY.');
  });
  it('accepts CASH and all static QR methods across payment account and cash inputs', () => {
    for (const method of ['CASH', 'BANKING', 'MOMO', 'VNPAY']) {
      expect(cashSummaryQuerySchema.validate({ paymentMethod: method }).error).toBeUndefined();
      expect(paymentAccountListQuerySchema.validate({ type: method }).error).toBeUndefined();
      expect(createCashTransactionSchema.validate({ type: 'INCOME', paymentMethod: method, amount: 1, description: 'Static QR receipt' }).error).toBeUndefined();
    }

    expect(activePaymentAccountQuerySchema.validate({}).error).toBeUndefined();
    expect(activePaymentAccountQuerySchema.validate({ type: 'CASH' }).error).toBeTruthy();
    expect(createPaymentAccountSchema.validate({ type: 'MOMO', accountName: 'POS Store', accountNumber: '0901234567' }).error).toBeUndefined();
    expect(createPaymentAccountSchema.validate({ type: 'VNPAY', accountName: 'POS Store', accountNumber: '0912345678' }).error).toBeUndefined();
    expect(updatePaymentAccountSchema.validate({ type: 'MOMO' }).error).toBeUndefined();
  });

});
