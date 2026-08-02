import { BadRequestError } from '../errors/AppError.js';

const badRequest = (message) => new BadRequestError(message);

export function resolveOrderFulfillment(currentUser, orderData) {
  const isStaffOrAdmin = currentUser.roles.some((role) =>
    ['ADMIN', 'STAFF'].includes(role)
  );

  if (isStaffOrAdmin && orderData.orderType !== 'IN_STORE') {
    throw badRequest('ADMIN/STAFF chỉ được tạo đơn hàng IN_STORE.');
  }

  if (!isStaffOrAdmin && orderData.orderType !== 'ONLINE') {
    throw badRequest('USER chỉ được tạo đơn hàng ONLINE.');
  }

  if (
    orderData.orderType === 'ONLINE' &&
    !['DELIVERY', 'TAKEAWAY'].includes(orderData.fulfillmentType)
  ) {
    throw badRequest(
      'ONLINE bắt buộc phải có fulfillmentType DELIVERY hoặc TAKEAWAY.'
    );
  }

  if (
    orderData.orderType === 'ONLINE' &&
    orderData.fulfillmentType === 'DELIVERY' &&
    !orderData.addressId
  ) {
    throw badRequest('DELIVERY bắt buộc phải có địa chỉ giao hàng.');
  }

  if (
    orderData.orderType === 'ONLINE' &&
    orderData.fulfillmentType === 'TAKEAWAY' &&
    orderData.addressId
  ) {
    throw badRequest('TAKEAWAY không được có địa chỉ giao hàng.');
  }

  if (
    orderData.orderType === 'ONLINE' &&
    orderData.fulfillmentType === 'TAKEAWAY' &&
    orderData.tableId
  ) {
    throw badRequest('TAKEAWAY không được gán bàn.');
  }

  return {
    customerId: isStaffOrAdmin
      ? orderData.customerId || null
      : currentUser.id,
    staffId: isStaffOrAdmin ? currentUser.id : null,
    fulfillmentType: orderData.fulfillmentType ?? null,
    addressId: orderData.addressId ?? null,
    tableId: orderData.tableId ?? null,
  };
}
