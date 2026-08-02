import { describe, expect, it } from 'vitest';
import { resolveOrderFulfillment } from '../src/domain/orderFulfillment.js';

describe('ONLINE fulfillment type', () => {
  it('requires DELIVERY or TAKEAWAY for an ONLINE Order', () => {
    expect(() =>
      resolveOrderFulfillment(
        { id: 10, roles: ['USER'] },
        {
          orderType: 'ONLINE',
          addressId: 8,
        }
      )
    ).toThrow('ONLINE bắt buộc phải có fulfillmentType');
  });
});
