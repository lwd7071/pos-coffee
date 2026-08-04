import React, { useState } from 'react';
import { toast } from 'sonner';
import { formatApiError } from '../../lib/utils.js';
import { Copy, Check, QrCode, AlertTriangle, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useUpdateOrderStatus } from '../../hooks/useOrders.js';
import { Button } from '../ui/button.jsx';
import { getPaymentMethodMeta } from '../../domain/paymentMethods.js';

export default function TransferPaymentStep({ account, amount, orderId, orderCode, onSuccess, onCancel }) {
  const paymentMeta = getPaymentMethodMeta(account?.type);
  const updateStatusMutation = useUpdateOrderStatus();
  const [copiedField, setCopiedField] = useState(null);

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(val) || 0);
  };

  const handleCopy = (text, fieldName) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    toast.success(`Đã sao chép ${fieldName}!`);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleConfirmTransfer = async () => {
    if (!orderId) {
      toast.error('Không tìm thấy thông tin đơn hàng.');
      return;
    }
    try {
      await updateStatusMutation.mutateAsync({ id: orderId, status: 'COMPLETED' });
      toast.success('Xác nhận thanh toán chuyển khoản thành công!');
      if (onSuccess) onSuccess();
    } catch (error) {
      const errMsg = formatApiError(error, 'Có lỗi xảy ra khi xác nhận thanh toán.');
      toast.error(errMsg);
    }
  };

  if (!account) {
    return (
      <div className="space-y-4 py-4 font-sans text-center">
        <div className="p-4 bg-amber-100/60 border border-amber/30 rounded-xl text-amber-dark flex flex-col items-center gap-2">
          <AlertTriangle className="w-8 h-8 text-terracotta" />
          <h3 className="font-bold text-base">Chưa cấu hình tài khoản nhận tiền</h3>
          <p className="text-xs text-coffee-light max-w-sm">
            {'Tài khoản QR đã chọn không còn khả dụng. Vui lòng chọn lại.'}
          </p>
        </div>
        <Button variant="outline" onClick={onCancel} className="border-cream-border text-coffee">
          <ArrowLeft className="w-4 h-4 mr-1" /> Quay lại chọn phương thức khác
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5 font-sans py-2">
      {/* Top info badge */}
      <div className="bg-cream/60 p-3 rounded-lg border border-cream-border flex items-center justify-between text-xs">
        <span className="text-coffee-light">Phương thức:</span>
        <span className="font-bold text-coffee uppercase">
          {paymentMeta.label}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
        {/* Left Column: Static QR Image */}
        <div className="flex flex-col items-center justify-center p-3 bg-white rounded-xl border border-cream-border shadow-sm min-h-[180px]">
          {account.qrImageUrl ? (
            <img
              src={account.qrImageUrl}
              alt={paymentMeta.qrLabel}
              className="w-40 h-40 object-contain rounded-lg"
            />
          ) : (
            <div className="flex flex-col items-center text-center p-4 text-coffee-light space-y-2">
              <QrCode className="w-10 h-10 text-coffee-light/40" />
              <p className="text-xs">Chưa có ảnh QR tĩnh</p>
              <p className="text-[11px] text-coffee-light/70">Vui lòng chuyển khoản thủ công theo thông tin bên cạnh</p>
            </div>
          )}
        </div>

        {/* Right Column: Account & Transfer Details */}
        <div className="space-y-3 text-xs">
          <div>
            <span className="text-coffee-light">{paymentMeta.recipientTypeLabel}:</span>
            <p className="font-bold text-coffee text-sm">{paymentMeta.recipientName || account.bankName || paymentMeta.shortLabel}</p>
          </div>

          <div>
            <span className="text-coffee-light">{paymentMeta.accountOwnerLabel}:</span>
            <p className="font-bold text-coffee text-sm uppercase">{account.accountName}</p>
          </div>

          <div>
            <span className="text-coffee-light">{paymentMeta.accountNumberLabel}:</span>
            <div className="flex items-center justify-between bg-cream p-2 rounded border border-cream-border mt-0.5 font-mono text-sm font-bold text-coffee">
              <span>{account.accountNumber}</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleCopy(account.accountNumber, paymentMeta.accountNumberLabel)}
                className="h-6 px-2 text-xs text-coffee hover:bg-cream-border/30"
              >
                {copiedField === paymentMeta.accountNumberLabel ? <Check className="w-3 h-3 text-sage-dark" /> : <Copy className="w-3 h-3" />}
              </Button>
            </div>
          </div>

          <div>
            <span className="text-coffee-light">Số tiền cần chuyển:</span>
            <p className="font-bold text-terracotta text-base">{formatCurrency(amount)}</p>
          </div>

          <div>
            <span className="text-coffee-light">Nội dung chuyển khoản (Mã đơn):</span>
            <div className="flex items-center justify-between bg-cream p-2 rounded border border-cream-border mt-0.5 font-mono text-sm font-bold text-coffee">
              <span>{orderCode || `POS-${orderId}`}</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleCopy(orderCode || `POS-${orderId}`, 'Nội dung chuyển khoản')}
                className="h-6 px-2 text-xs text-coffee hover:bg-cream-border/30"
              >
                {copiedField === 'Nội dung chuyển khoản' ? <Check className="w-3 h-3 text-sage-dark" /> : <Copy className="w-3 h-3" />}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Action Footer */}
      <div className="pt-3 border-t border-cream-border flex justify-end gap-3">
        <Button variant="outline" onClick={onCancel} className="border-cream-border text-coffee">
          Quay lại
        </Button>
        <Button
          onClick={handleConfirmTransfer}
          disabled={updateStatusMutation.isPending}
          className="bg-sage hover:bg-sage/90 text-sage-dark font-bold gap-2"
        >
          <CheckCircle2 className="w-4 h-4" />
          Xác nhận đã nhận chuyển khoản
        </Button>
      </div>
    </div>
  );
}
