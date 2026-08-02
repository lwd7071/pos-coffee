import { describe, expect, it } from 'vitest';
import { resolveUnauthorizedRedirect } from './unauthorizedRedirect.js';

describe('unauthorized redirect policy for staff screens', () => {
  it('returns the staff/admin login without a customer redirect', () => {
    expect(
      resolveUnauthorizedRedirect({
        pathname: '/dashboard',
        search: '',
        requestUrl: '/dashboard/overview',
      })
    ).toBe('/login');
  });
});
