import { describe, expect, it } from 'vitest';
import { resolveOrderFulfillment } from '../src/domain/orderFulfillment.js';

describe('Order fulfillment rules', () => {
  it('rejects an IN_STORE Order created by a USER', () => {
    expect(() =>
      resolveOrderFulfillment(
        { id: 10, roles: ['USER'] },
        {
          orderType: 'IN_STORE',
          fulfillmentType: null,
          tableId: 1,
          customerId: 999,
        }
      )
    ).toThrow('USER chỉ được tạo đơn hàng ONLINE');
  });
});
