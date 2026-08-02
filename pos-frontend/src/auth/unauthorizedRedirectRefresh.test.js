import { describe, expect, it } from 'vitest';
import { resolveUnauthorizedRedirect } from './unauthorizedRedirect.js';

describe('unauthorized redirect policy for refresh requests', () => {
  it.each(['/auth/refresh', '/auth/refresh-token'])(
    'does not recursively redirect the refresh endpoint %s',
    (requestUrl) => {
      expect(
        resolveUnauthorizedRedirect({
          pathname: '/my-orders',
          search: '',
          requestUrl,
        })
      ).toBeNull();
    }
  );
});
