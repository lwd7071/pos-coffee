const CUSTOMER_PATH_PREFIXES = [
  '/cart',
  '/checkout',
  '/customer',
  '/menu',
  '/my-addresses',
  '/my-orders',
  '/order-success',
];

export function resolveUnauthorizedRedirect({
  pathname,
  search = '',
  requestUrl,
}) {
  if (
    ['/auth/login', '/auth/register', '/auth/refresh', '/auth/refresh-token']
      .includes(requestUrl)
  ) {
    return null;
  }

  const isCustomerPath = CUSTOMER_PATH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (!isCustomerPath) {
    return '/login';
  }

  const requestedUrl = `${pathname}${search}`;
  return `/customer/login?redirect=${encodeURIComponent(requestedUrl)}`;
}
