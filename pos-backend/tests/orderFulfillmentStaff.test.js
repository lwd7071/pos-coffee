import { describe, expect, it } from 'vitest';
import { resolveOrderFulfillment } from '../src/domain/orderFulfillment.js';

describe('STAFF Order channel rules', () => {
  it('rejects an ONLINE Order created by STAFF', () => {
    expect(() =>
      resolveOrderFulfillment(
        { id: 20, roles: ['STAFF'] },
        {
          orderType: 'ONLINE',
          fulfillmentType: 'TAKEAWAY',
        }
      )
    ).toThrow('ADMIN/STAFF chỉ được tạo đơn hàng IN_STORE');
  });
});
