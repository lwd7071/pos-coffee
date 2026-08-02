import { describe, expect, it } from 'vitest';
import { resolveOrderFulfillment } from '../src/domain/orderFulfillment.js';

describe('TAKEAWAY table rules', () => {
  it('rejects a table on an ONLINE TAKEAWAY Order', () => {
    expect(() =>
      resolveOrderFulfillment(
        { id: 10, roles: ['USER'] },
        {
          orderType: 'ONLINE',
          fulfillmentType: 'TAKEAWAY',
          tableId: 3,
        }
      )
    ).toThrow('TAKEAWAY không được gán bàn');
  });
});
