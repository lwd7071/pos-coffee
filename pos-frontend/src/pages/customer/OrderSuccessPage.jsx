import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, QrCode, ClipboardList, ArrowRight } from 'lucide-react';
import { orderApi } from '../../api/orderApi.js';
import { Button } from '../../components/ui/button.jsx';
import { getFulfillmentLabel } from '../../domain/orderFulfillment.js';
import CustomerQueryError from '../../components/customer/CustomerQueryError.jsx';
import { getPaymentMethodMeta, isQrPaymentMethod } from '../../domain/paymentMethods.js';

export default function OrderSuccessPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  // Fetch Order Details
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
  const isQrPayment = isQrPaymentMethod(payment?.method);
  const paymentAccount = payment?.paymentAccount ?? null;
  const paymentMeta = getPaymentMethodMeta(payment?.method);

  if (isLoading) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center space-y-4">
        <div className="w-12 h-12 border-4 border-rust border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-sm text-coffee-light">Đang tải thông tin đơn hàng...</p>
      </div>
    );
  }

  if (isError) {
    return (
      <CustomerQueryError
        error={error}
        onRetry={refetch}
        title="Không thể tải đơn hàng"
      />
    );
  }

  if (!order) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center space-y-4">
        <h2 className="text-xl font-bold text-coffee">Không tìm thấy đơn hàng</h2>
        <Button onClick={() => navigate('/menu')} className="bg-rust text-white">
          Quay về Thực Đơn
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 py-4">
      {/* Success Badge Banner */}
      <div className="bg-white rounded-3xl p-8 border border-amber-900/10 shadow-lg text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-xs">
          <CheckCircle2 className="w-10 h-10" />
        </div>
        <div className="space-y-1">
          <h1 className="text-2xl font-bold font-serif text-coffee">Đặt Hàng Thành Công!</h1>
          <p className="text-sm text-coffee-light">
            Cảm ơn bạn đã tin tưởng lựa chọn Coffee POS. Đơn hàng của bạn đang được xử lý.
          </p>
        </div>

        {/* Order Details Snippet */}
        <div className="bg-cream-dark/60 rounded-2xl p-4 border border-amber-900/5 max-w-md mx-auto space-y-2 text-sm text-left">
          <div className="flex justify-between">
            <span className="text-coffee-light">Mã đơn hàng:</span>
            <span className="font-bold text-rust">{order.orderCode}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-coffee-light">Hình thức:</span>
            <span className="font-bold text-coffee">{getFulfillmentLabel(order)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-coffee-light">Tổng tiền:</span>
            <span className="font-bold text-coffee">{Number(order.total).toLocaleString('vi-VN')}đ</span>
          </div>
          <div className="flex justify-between">
            <span className="text-coffee-light">Trạng thái:</span>
            <span className="bg-amber-100 text-amber-800 text-xs font-bold px-2.5 py-0.5 rounded-full">
              Chờ xác nhận
            </span>
          </div>
        </div>

        {/* Static QR transfer section */}
        {isQrPayment && paymentAccount && (
          <div className="mt-6 p-6 rounded-2xl bg-amber-50/80 border border-amber-200 text-left space-y-4">
            <div className="flex items-center space-x-2 text-amber-900 font-bold text-base">
              <QrCode className="w-5 h-5 text-rust" />
              <span>{paymentMeta.label}</span>
            </div>
            <p className="text-xs text-amber-800">
              Vui lòng quét mã QR bên dưới bằng {paymentMeta.scanApplicationLabel} để hoàn tất thanh toán cho đơn hàng này.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-6 pt-2">
              {paymentAccount.qrImageUrl ? (
                <div className="w-48 h-48 rounded-xl bg-white p-2 border border-amber-300 shadow-md">
                  <img
                    src={paymentAccount.qrImageUrl}
                    alt={paymentMeta.qrLabel}
                    className="w-full h-full object-contain"
                  />
                </div>
              ) : (
                <div className="w-48 h-48 rounded-xl bg-white border border-amber-300 flex items-center justify-center text-amber-700 font-bold">
                  {paymentMeta.qrLabel}
                </div>
              )}

              <div className="space-y-2 text-xs text-amber-900">
                <div>
                  <span className="text-amber-700 block">{paymentMeta.recipientTypeLabel}:</span>
                  <span className="font-bold text-sm">{paymentMeta.recipientName || paymentAccount.bankName || paymentMeta.shortLabel}</span>
                </div>
                <div>
                  <span className="text-amber-700 block">{paymentMeta.accountNumberLabel}:</span>
                  <span className="font-bold text-sm text-rust tracking-wider">
                    {paymentAccount.accountNumber}
                  </span>
                </div>
                <div>
                  <span className="text-amber-700 block">{paymentMeta.accountOwnerLabel}:</span>
                  <span className="font-bold text-sm uppercase">{paymentAccount.accountName}</span>
                </div>
                <div>
                  <span className="text-amber-700 block">Nội dung chuyển khoản:</span>
                  <span className="font-mono bg-white px-2 py-1 rounded border border-amber-200 font-bold text-coffee">
                    {order.orderCode}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {isQrPayment && !paymentAccount && (
          <p className="text-sm text-amber-800">{'Thông tin tài khoản nhận tiền không còn khả dụng'}</p>
        )}

        {/* Next Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
          <Button
            onClick={() => navigate(`/my-orders/${order.id}`)}
            className="w-full sm:w-auto bg-rust hover:bg-rust-dark text-white font-semibold shadow-sm"
          >
            <ClipboardList className="w-4 h-4 mr-2" />
            Theo Dõi Đơn Hàng
          </Button>

          <Button
            variant="outline"
            onClick={() => navigate('/menu')}
            className="w-full sm:w-auto border-amber-900/20 text-coffee hover:bg-cream-dark"
          >
            Tiếp Tục Mua Sắm
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
      </div>
    </div>
  );
}
