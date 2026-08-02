import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, MapPin, QrCode, CheckCircle2, Coffee } from 'lucide-react';
import { orderApi } from '../../api/orderApi.js';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { getFulfillmentDescription, getFulfillmentLabel } from '../../domain/orderFulfillment.js';
import CustomerQueryError from '../../components/customer/CustomerQueryError.jsx';
import { getPaymentMethodMeta, isQrPaymentMethod } from '../../domain/paymentMethods.js';

const TIMELINE_STEPS = [
  { key: 'PENDING', title: 'Chờ Xác Nhận', desc: 'Đã nhận đơn hàng' },
  { key: 'PROCESSING', title: 'Đang Chế Biến', desc: 'Nhà hàng đang pha chế / chuẩn bị' },
  { key: 'COMPLETED', title: 'Hoàn Thành', desc: 'Đơn hàng đã phục vụ / giao thành công' },
];

export default function MyOrderDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const {
    data: orderResponse,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['customer-order', id],
    queryFn: () => orderApi.getOrder(id),
    enabled: Boolean(id),
  });

  const order = orderResponse?.data;
  const payment = order?.payments?.[0];
  const isQrPending = isQrPaymentMethod(payment?.method) && payment?.status === 'PENDING';
  const paymentAccount = payment?.paymentAccount ?? null;
  const paymentMeta = getPaymentMethodMeta(payment?.method);

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto py-16 text-center space-y-4">
        <div className="w-12 h-12 border-4 border-rust border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-sm text-coffee-light">Đang tải chi tiết đơn hàng...</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="max-w-3xl mx-auto py-8">
        <CustomerQueryError
          error={error}
          onRetry={() => refetch()}
          title="Không thể tải chi tiết đơn hàng"
        />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-3xl mx-auto py-16 text-center space-y-4">
        <h2 className="text-xl font-bold text-coffee">Không tìm thấy đơn hàng</h2>
        <button onClick={() => navigate('/my-orders')} className="text-rust font-semibold">
          Quay lại danh sách đơn hàng
        </button>
      </div>
    );
  }

  const isCancelled = order.status === 'CANCELLED';

  // Determine current timeline step index
  const getStepStatus = (stepKey) => {
    if (isCancelled) return 'CANCELLED';
    const statusOrder = ['PENDING', 'PROCESSING', 'COMPLETED'];
    const currentIndex = statusOrder.indexOf(order.status);
    const stepIndex = statusOrder.indexOf(stepKey);

    if (stepIndex < currentIndex) return 'DONE';
    if (stepIndex === currentIndex) return 'CURRENT';
    return 'FUTURE';
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-12">
      {/* Back Header */}
      <div className="flex items-center space-x-3">
        <button
          onClick={() => navigate('/my-orders')}
          className="p-2 rounded-xl bg-white text-coffee hover:bg-cream-dark border border-amber-900/10 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold font-serif text-coffee">Chi Tiết Đơn Hàng #{order.orderCode}</h1>
          <span className="text-xs text-coffee-light">
            Ngày đặt: {new Date(order.createdAt).toLocaleString('vi-VN')}
          </span>
        </div>
      </div>

      {/* 1. Status Progress Timeline */}
      <div className="bg-white rounded-3xl p-6 border border-amber-900/10 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-amber-900/10 pb-4">
          <span className="font-bold text-coffee text-sm font-serif">Tiến Trình Đơn Hàng</span>
          <StatusBadge status={order.status} />
        </div>

        {!isCancelled ? (
          <div className="grid grid-cols-3 gap-4 pt-2">
            {TIMELINE_STEPS.map((step) => {
              const state = getStepStatus(step.key);
              let iconBg = 'bg-cream-dark text-coffee-light/50 border-amber-900/10';
              let textColor = 'text-coffee-light';

              if (state === 'DONE') {
                iconBg = 'bg-emerald-600 text-white shadow-xs';
                textColor = 'text-emerald-800 font-semibold';
              } else if (state === 'CURRENT') {
                iconBg = 'bg-rust text-white shadow-md animate-bounce';
                textColor = 'text-rust font-bold';
              }

              return (
                <div key={step.key} className="flex flex-col items-center text-center space-y-2">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center border transition-all ${iconBg}`}
                  >
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className={`text-xs ${textColor}`}>{step.title}</h4>
                    <p className="text-[10px] text-coffee-light/70 hidden sm:block mt-0.5">{step.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-4 rounded-2xl bg-red-50 text-red-700 border border-red-200 text-sm font-semibold text-center">
            Đơn hàng này đã bị hủy.
          </div>
        )}
      </div>

      {/* 2. Static QR transfer box for a pending QR payment */}
      {isQrPending && paymentAccount && (
        <div className="bg-amber-50 rounded-3xl p-6 border border-amber-200 shadow-xs space-y-4">
          <div className="flex items-center space-x-2 text-amber-900 font-bold text-base">
            <QrCode className="w-5 h-5 text-rust" />
            <span>{paymentMeta.label}</span>
          </div>
          <p className="text-xs text-amber-800">
            Đơn hàng của bạn đang chờ chuyển khoản. Vui lòng quét mã QR bên dưới để thanh toán.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-6 pt-2">
            {paymentAccount.qrImageUrl ? (
              <div className="w-44 h-44 rounded-xl bg-white p-2 border border-amber-300 shadow-md">
                <img
                  src={paymentAccount.qrImageUrl}
                  alt={paymentMeta.qrLabel}
                  className="w-full h-full object-contain"
                />
              </div>
            ) : (
              <div className="w-44 h-44 rounded-xl bg-white border border-amber-300 flex items-center justify-center text-amber-700 font-bold">
                {paymentMeta.qrLabel}
              </div>
            )}

            <div className="space-y-1.5 text-xs text-amber-900">
              <div>
                <span className="text-amber-700 block">{paymentMeta.recipientTypeLabel}:</span>
                <span className="font-bold text-sm">{paymentMeta.recipientName || paymentAccount.bankName || paymentMeta.shortLabel}</span>
              </div>
              <div>
                <span className="text-amber-700 block">{paymentMeta.accountNumberLabel}:</span>
                <span className="font-bold text-sm text-rust">{paymentAccount.accountNumber}</span>
              </div>
              <div>
                <span className="text-amber-700 block">{paymentMeta.accountOwnerLabel}:</span>
                <span className="font-bold text-sm uppercase">{paymentAccount.accountName}</span>
              </div>
              <div>
                <span className="text-amber-700 block">Nội dung chuyển khoản:</span>
                <span className="font-mono bg-white px-2 py-0.5 rounded border border-amber-200 font-bold text-coffee">
                  {order.orderCode}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {isQrPending && !paymentAccount && (
        <p className="text-sm text-amber-800">{'Thông tin tài khoản nhận tiền không còn khả dụng'}</p>
      )}

      {/* 3. Items & Payment Summary */}
      <div className="bg-white rounded-3xl p-6 border border-amber-900/10 shadow-xs space-y-6">
        <h3 className="font-bold text-coffee text-base font-serif border-b border-amber-900/10 pb-3">
          Danh Sách Món Ăn & Đồ Uống
        </h3>

        <div className="space-y-4">
          {order.orderItems?.map((item) => (
            <div key={item.id} className="flex items-center justify-between text-sm">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 rounded-xl bg-cream-dark shrink-0 overflow-hidden border border-amber-900/5">
                  {item.product?.imageUrl ? (
                    <img src={item.product.imageUrl} alt={item.product.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-coffee-light/40">
                      <Coffee className="w-5 h-5" />
                    </div>
                  )}
                </div>
                <div>
                  <h4 className="font-bold text-coffee">{item.product?.name}</h4>
                  <span className="text-xs text-coffee-light">Số lượng: x{item.quantity}</span>
                  {item.notes && <p className="text-[11px] text-rust">Ghi chú: {item.notes}</p>}
                </div>
              </div>

              <div className="font-bold text-coffee">
                {(Number(item.unitPrice) * item.quantity).toLocaleString('vi-VN')}đ
              </div>
            </div>
          ))}
        </div>

        {/* Pricing breakdown */}
        <div className="border-t border-amber-900/10 pt-4 space-y-2 text-xs">
          <div className="flex justify-between text-coffee-light">
            <span>Tạm tính</span>
            <span>{Number(order.subtotal).toLocaleString('vi-VN')}đ</span>
          </div>

          {Number(order.discountAmount) > 0 && (
            <div className="flex justify-between text-emerald-600 font-medium">
              <span>Giảm giá mã coupon</span>
              <span>-{Number(order.discountAmount).toLocaleString('vi-VN')}đ</span>
            </div>
          )}

          <div className="border-t border-amber-900/10 pt-3 flex justify-between items-baseline text-sm">
            <span className="font-bold text-coffee">Tổng thanh toán</span>
            <span className="text-xl font-bold text-rust">{Number(order.total).toLocaleString('vi-VN')}đ</span>
          </div>
        </div>
      </div>

      {/* 4. Receiver Info */}
      <div className="bg-white rounded-3xl p-6 border border-amber-900/10 shadow-xs space-y-3 text-sm">
        <h3 className="font-bold text-coffee text-base font-serif border-b border-amber-900/10 pb-3 flex items-center space-x-2">
          <MapPin className="w-4 h-4 text-rust" />
          <span>Thông Tin Nhận Hàng</span>
        </h3>

        <p className="text-xs font-bold text-rust">{getFulfillmentLabel(order)}</p>

        {order.address ? (
          <div className="space-y-1 text-xs text-coffee">
            <p className="font-bold">{order.address.receiverName} ({order.address.receiverPhone})</p>
            <p className="text-coffee-light">
              {order.address.addressDetail}, {order.address.ward}, {order.address.district}, {order.address.province}
            </p>
          </div>
        ) : (
          <div className="text-xs text-coffee-light">{getFulfillmentDescription(order)}</div>
        )}
      </div>
    </div>
  );
}
