import { describe, expect, it } from 'vitest';
import { resolvePosOrderContext } from './posOrderContext.js';

describe('POS order route context', () => {
  it('keeps the counter cart key internal while exposing a null API table id', () => {
    expect(resolvePosOrderContext('counter')).toEqual({
      cartKey: 'counter',
      apiTableId: null,
      isCounter: true,
    });
  });

  it('resolves a positive numeric table route without changing its API id', () => {
    expect(resolvePosOrderContext('12')).toEqual({
      cartKey: 12,
      apiTableId: 12,
      isCounter: false,
    });
  });
  it('rejects invalid, zero-padded, zero, and unsafe table routes', () => {
    expect(resolvePosOrderContext('not-a-table')).toBeNull();
    expect(resolvePosOrderContext('0')).toBeNull();
    expect(resolvePosOrderContext('01')).toBeNull();
    expect(resolvePosOrderContext('9007199254740992')).toBeNull();
  });

});
