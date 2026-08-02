import { describe, expect, it } from 'vitest';
import { createOrderSchema } from '../src/validations/orderValidation.js';

describe('DELIVERY address validation', () => {
  it('rejects an ONLINE DELIVERY payload without addressId', () => {
    const { error } = createOrderSchema.validate({
      orderType: 'ONLINE',
      fulfillmentType: 'DELIVERY',
      paymentMethod: 'CASH',
      items: [{ productId: 1, quantity: 1 }],
    });

    expect(error?.message).toContain(
      'DELIVERY bắt buộc phải có địa chỉ giao hàng'
    );
  });
});
