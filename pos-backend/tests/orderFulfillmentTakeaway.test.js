import { describe, expect, it } from 'vitest';
import { resolveOrderFulfillment } from '../src/domain/orderFulfillment.js';

describe('TAKEAWAY Order rules', () => {
  it('rejects an address on an ONLINE TAKEAWAY Order', () => {
    expect(() =>
      resolveOrderFulfillment(
        { id: 10, roles: ['USER'] },
        {
          orderType: 'ONLINE',
          fulfillmentType: 'TAKEAWAY',
          addressId: 8,
        }
      )
    ).toThrow('TAKEAWAY không được có địa chỉ giao hàng');
  });
});
