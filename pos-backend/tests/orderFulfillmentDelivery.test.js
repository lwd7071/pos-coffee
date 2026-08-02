import { describe, expect, it } from 'vitest';
import { resolveOrderFulfillment } from '../src/domain/orderFulfillment.js';

describe('DELIVERY Order rules', () => {
  it('requires an address for an ONLINE DELIVERY Order', () => {
    expect(() =>
      resolveOrderFulfillment(
        { id: 10, roles: ['USER'] },
        {
          orderType: 'ONLINE',
          fulfillmentType: 'DELIVERY',
          paymentMethod: 'CASH',
        }
      )
    ).toThrow('DELIVERY bắt buộc phải có địa chỉ giao hàng');
  });
});
