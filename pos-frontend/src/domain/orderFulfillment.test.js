import { describe, expect, it } from 'vitest';
import {
  getFulfillmentLabel,
  getFulfillmentDescription,
  getOrderLocationLabel,
  getOrderServiceLabel,
} from './orderFulfillment.js';

describe('customer order fulfillment presentation', () => {
  it('maps persisted fulfillment values without inferring from address presence', () => {
    expect(getFulfillmentLabel({ fulfillmentType: 'DELIVERY' })).toBe(
      'Giao tận nơi'
    );
    expect(getFulfillmentLabel({ fulfillmentType: 'TAKEAWAY' })).toBe(
      'Tự đến lấy'
    );
    expect(getFulfillmentLabel({ orderType: 'IN_STORE' })).toBe('Tại quầy');
    expect(
      getFulfillmentDescription({ fulfillmentType: 'TAKEAWAY' })
    ).toContain('tại quán');
  });
  it('labels no-table IN_STORE orders as counter takeaway', () => {
    const counterOrder = { orderType: 'IN_STORE', tableId: null, table: null };
    expect(getOrderLocationLabel(counterOrder)).toBe('Mang \u0111i t\u1ea1i qu\u1ea7y');
    expect(getOrderServiceLabel(counterOrder)).toBe('Mang \u0111i t\u1ea1i qu\u1ea7y');
    expect(getOrderLocationLabel(counterOrder)).not.toMatch(/N\/A|undefined/);
  });

  it('keeps real table and ONLINE fulfillment labels', () => {
    expect(getOrderLocationLabel({ orderType: 'IN_STORE', tableId: 3, table: { tableName: 'B\u00e0n 3' } })).toBe('B\u00e0n 3');
    expect(getOrderServiceLabel({ orderType: 'IN_STORE', tableId: 3 })).toBe('\u0102n t\u1ea1i qu\u00e1n');
    expect(getOrderServiceLabel({ orderType: 'ONLINE', fulfillmentType: 'TAKEAWAY' })).toBe(getFulfillmentLabel({ fulfillmentType: 'TAKEAWAY' }));
  });

});
