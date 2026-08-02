import { describe, expect, it } from 'vitest';
import { createOrderSchema } from '../src/validations/orderValidation.js';

describe('create Order fulfillment validation', () => {
  it('accepts an ONLINE TAKEAWAY payload without address or table', () => {
    const { error, value } = createOrderSchema.validate({
      orderType: 'ONLINE',
      fulfillmentType: 'TAKEAWAY',
      paymentMethod: 'CASH',
      items: [{ productId: 1, quantity: 1 }],
    });

    expect(error).toBeUndefined();
    expect(value.fulfillmentType).toBe('TAKEAWAY');
  });
});
