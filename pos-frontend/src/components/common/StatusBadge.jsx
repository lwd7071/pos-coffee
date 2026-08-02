import React from 'react';
import { Badge } from '../ui/badge.jsx';

export const ORDER_STATUS_CONFIG = {
  PENDING: { label: 'Chờ Xác Nhận', style: 'bg-amber/20 text-amber-dark border-amber/30' },
  PROCESSING: { label: 'Đang Chế Biến', style: 'bg-amber/20 text-amber-dark border-amber/30' },
  COMPLETED: { label: 'Hoàn Thành', style: 'bg-sage/20 text-sage-dark border-sage/30' },
  CANCELLED: { label: 'Đã Hủy', style: 'bg-rust/15 text-rust-dark border-rust/20' },
};

export default function StatusBadge({ status }) {
  const getStatusStyleAndLabel = (status) => {
    // Check if it's an order status
    if (ORDER_STATUS_CONFIG[status]) {
      return ORDER_STATUS_CONFIG[status];
    }

    switch (status) {
      // Table Statuses
      case 'AVAILABLE':
        return { style: 'bg-sage text-sage-dark border-sage-dark/10', label: 'Trống' };
      case 'OCCUPIED':
        return { style: 'bg-amber text-amber-dark border-amber-dark/10', label: 'Có khách' };
      case 'RESERVED':
        return { style: 'bg-blue-100 text-blue-800 border-blue-200', label: 'Đặt trước' };
      default:
        return { style: 'bg-gray-100 text-gray-800 border-gray-200', label: status };
    }
  };

  const { style, label } = getStatusStyleAndLabel(status);

  return (
    <Badge variant="outline" className={`font-sans font-medium px-2 py-0.5 rounded-full ${style}`}>
      {label}
    </Badge>
  );
}
