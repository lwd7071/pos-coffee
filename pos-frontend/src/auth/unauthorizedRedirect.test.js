import { describe, expect, it } from 'vitest';
import { resolveUnauthorizedRedirect } from './unauthorizedRedirect.js';

describe('unauthorized redirect policy', () => {
  it('returns customer login with the current customer URL preserved', () => {
    expect(
      resolveUnauthorizedRedirect({
        pathname: '/my-orders/42',
        search: '?tab=status',
        requestUrl: '/orders/42',
      })
    ).toBe(
      '/customer/login?redirect=%2Fmy-orders%2F42%3Ftab%3Dstatus'
    );
  });
});
