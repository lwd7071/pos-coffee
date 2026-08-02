import React from 'react';
import { getOrderLocationLabel } from '../../domain/orderFulfillment.js';
import { getPaymentMethodMeta } from '../../domain/paymentMethods.js';

export default function PrintReceipt({ order }) {
  if (!order) return null;

  const formatDate = (dateStr) => {
    if (!dateStr) return new Date().toLocaleString('vi-VN');
    return new Date(dateStr).toLocaleString('vi-VN');
  };

  return (
    <div className="hidden print:block w-[80mm] p-4 bg-white text-black font-mono text-xs leading-tight mx-auto">
      <div className="text-center space-y-1 mb-4 border-b border-dashed border-gray-400 pb-2">
        <h2 className="text-sm font-bold uppercase">COFFEE POS SHOP</h2>
        <p>123 Đường Cà Phê, Quận 1, TP. HCM</p>
        <p>SĐT: 090.000.0001</p>
      </div>

      <div className="space-y-1 mb-4 border-b border-dashed border-gray-400 pb-2">
        <p><span className="font-bold">Mã ĐH:</span> #{order.id}</p>
        <p><span className="font-bold">{'Phục vụ:'}</span> {getOrderLocationLabel(order)}</p>
        {order.payment?.method && <p><span className="font-bold">{'Thanh toán:'}</span> {getPaymentMethodMeta(order.payment.method).label}</p>}
        <p><span className="font-bold">Thời gian:</span> {formatDate(order.createdAt)}</p>
        <p><span className="font-bold">Nhân viên:</span> {order.staffName || 'Nhân viên bán hàng'}</p>
      </div>

      {/* Items table */}
      <table className="w-full text-left mb-4 border-b border-dashed border-gray-400 pb-2">
        <thead>
          <tr className="border-b border-dashed border-gray-400">
            <th className="pb-1 font-bold">Tên món</th>
            <th className="pb-1 text-center font-bold">SL</th>
            <th className="pb-1 text-right font-bold">Thành tiền</th>
          </tr>
        </thead>
        <tbody>
          {order.items && order.items.map((item, idx) => (
            <tr key={idx}>
              <td className="py-1">
                {item.name}
                {item.notes && <div className="text-[10px] italic">({item.notes})</div>}
              </td>
              <td className="py-1 text-center">{item.quantity}</td>
              <td className="py-1 text-right">
                {(item.price * item.quantity).toLocaleString('vi-VN')}đ
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Pricing totals */}
      <div className="space-y-1 text-right mb-4 border-b border-dashed border-gray-400 pb-2">
        <p>Tạm tính: {order.subtotal?.toLocaleString('vi-VN')}đ</p>
        {order.discountAmount > 0 && (
          <p>Giảm giá: -{order.discountAmount.toLocaleString('vi-VN')}đ</p>
        )}
        <p className="text-sm font-bold">
          Tổng cộng: {order.total?.toLocaleString('vi-VN')}đ
        </p>
      </div>

      <div className="text-center space-y-1 mt-6">
        <p className="font-bold">CẢM ƠN QUÝ KHÁCH</p>
        <p>HẸN GẶP LẠI!</p>
      </div>
    </div>
  );
}
