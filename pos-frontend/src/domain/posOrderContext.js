export const COUNTER_CART_KEY = 'counter';

export function resolvePosOrderContext(routeTableId) {
  if (routeTableId === COUNTER_CART_KEY) {
    return {
      cartKey: COUNTER_CART_KEY,
      apiTableId: null,
      isCounter: true,
    };
  }

  if (/^[1-9]\d*$/.test(routeTableId)) {
    const tableId = Number(routeTableId);
    if (Number.isSafeInteger(tableId)) {
      return {
        cartKey: tableId,
        apiTableId: tableId,
        isCounter: false,
      };
    }
  }

  return null;
}
