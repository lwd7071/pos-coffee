import { describe, expect, it } from 'vitest';
import { createOrderSchema } from '../src/validations/orderValidation.js';

describe('TAKEAWAY table validation', () => {
  it('rejects tableId on an ONLINE TAKEAWAY payload', () => {
    const { error } = createOrderSchema.validate({
      orderType: 'ONLINE',
      fulfillmentType: 'TAKEAWAY',
      tableId: 3,
      paymentMethod: 'CASH',
      items: [{ productId: 1, quantity: 1 }],
    });

    expect(error?.message).toContain(
      'Đơn hàng ONLINE không được gán bàn'
    );
  });
});
