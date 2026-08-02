import { describe, expect, it } from 'vitest';
import { resolveUnauthorizedRedirect } from './unauthorizedRedirect.js';

describe('unauthorized redirect policy for authentication requests', () => {
  it('does not redirect a rejected customer login request', () => {
    expect(
      resolveUnauthorizedRedirect({
        pathname: '/customer/login',
        search: '?redirect=%2Fcheckout',
        requestUrl: '/auth/login',
      })
    ).toBeNull();
  });
});
