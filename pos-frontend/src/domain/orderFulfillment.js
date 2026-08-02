const FULFILLMENT_LABELS = {
  DELIVERY: 'Giao tận nơi',
  TAKEAWAY: 'Tự đến lấy',
};

export function getFulfillmentLabel(order) {
  return FULFILLMENT_LABELS[order?.fulfillmentType] ?? 'Tại quầy';
}

export function getFulfillmentDescription(order) {
  if (order?.fulfillmentType === 'DELIVERY') {
    return 'Giao hàng đến địa chỉ đã chọn';
  }

  if (order?.fulfillmentType === 'TAKEAWAY') {
    return 'Tự đến lấy tại quán';
  }

  return 'Phục vụ tại quầy';
}

const COUNTER_ORDER_LABEL = 'Mang đi tại quầy';

export function getOrderLocationLabel(order) {
  if (order?.orderType !== 'IN_STORE') return 'Không gán bàn';
  if (order.table?.tableName) return order.table.tableName;
  if (order.tableName) return order.tableName;
  if (Number(order.tableId) > 0) return 'Bàn ' + order.tableId;
  return COUNTER_ORDER_LABEL;
}

export function getOrderServiceLabel(order) {
  if (order?.orderType === 'IN_STORE') {
    return Number(order.tableId) > 0 || order.table?.tableName || order.tableName
      ? 'Ăn tại quán'
      : COUNTER_ORDER_LABEL;
  }
  return getFulfillmentLabel(order);
}
