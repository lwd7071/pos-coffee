import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { orderApi } from '../../api/orderApi.js';
import { useCartStore } from '../../stores/cartStore.js';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../ui/dialog.jsx';
import { Button } from '../ui/button.jsx';
import { DollarSign, Building2, Loader2, Printer, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import { formatApiError } from '../../lib/utils.js';
import TransferPaymentStep from './TransferPaymentStep.jsx';
import PrintReceipt from './PrintReceipt.jsx';
import { useActivePaymentAccounts } from '../../hooks/usePaymentAccounts.js';
import { getPaymentMethodMeta } from '../../domain/paymentMethods.js';

export default function PaymentModal({
  isOpen,
  onClose,
  cartKey,
  tableId,
  isCounterOrder = false,
  cart,
  total,
}) {
  const navigate = useNavigate();
  const clearCart = useCartStore((state) => state.clearCart);
  const resolvedCartKey = cartKey ?? tableId;
  const { data: activeQrAccounts = [] } = useActivePaymentAccounts();

  // States: 'select' | 'processing' | 'transfer' | 'success' | 'error'
  const [step, setStep] = useState('select');
  const [paymentMethod, setPaymentMethod] = useState(null);
  const [selectedPaymentAccount, setSelectedPaymentAccount] = useState(null);
  const [loading, setLoading] = useState(false);
  const [pendingOrder, setPendingOrder] = useState(null);
  const [successOrder, setSuccessOrder] = useState(null);

  // Reset modal state when closed
  const handleClose = () => {
    if (loading) return;
    setStep('select');
    setPaymentMethod(null);
    setSelectedPaymentAccount(null);
    setPendingOrder(null);
    onClose();
  };

  // 1. Handle Cash Payment (Instant auto-complete, NO active account API call required)
  const handleCashPayment = async () => {
    setLoading(true);
    setStep('processing');
    try {
      const orderPayload = {
        tableId,
        orderType: 'IN_STORE',
        paymentMethod: 'CASH',
        couponCode: cart.couponCode,
        items: cart.items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          notes: item.notes || '',
        })),
      };

      const response = await orderApi.createOrder(orderPayload);
      const newOrder = response.data;

      // Clear cart immediately on cash success
      clearCart(resolvedCartKey);
      setSuccessOrder(newOrder);
      setStep('success');
      toast.success('Đơn hàng đã được tạo thành công (Tiền mặt)!');
    } catch (error) {
      console.error(error);
      const msg = formatApiError(error, 'Có lỗi xảy ra khi tạo đơn hàng.');
      toast.error(msg);
      setStep('error');
    } finally {
      setLoading(false);
    }
  };

  // 2. Handle Transfer Payment (BANKING - Creates PENDING order & shows QR)
  const handleTransferInit = async (account) => {
    const method = account.type;
    setLoading(true);
    setPaymentMethod(method);
    setSelectedPaymentAccount(account);
    setStep('processing');
    try {
      const orderPayload = {
        tableId,
        orderType: 'IN_STORE',
        paymentMethod: method,
        paymentAccountId: account.id,
        couponCode: cart.couponCode,
        items: cart.items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          notes: item.notes || '',
        })),
      };

      const response = await orderApi.createOrder(orderPayload);
      const newOrder = response.data;
      setPendingOrder(newOrder);
      setStep('transfer');
    } catch (error) {
      console.error(error);
      const msg = formatApiError(error, `Có lỗi xảy ra khi tạo đơn hàng (${method}).`);
      toast.error(msg);
      setStep('error');
    } finally {
      setLoading(false);
    }
  };

  // Callback when transfer is confirmed by staff in TransferPaymentStep
  const handleTransferSuccess = () => {
    clearCart(resolvedCartKey);
    setSuccessOrder(pendingOrder);
    setStep('success');
  };

  const handlePrint = () => {
    window.print();
  };

  const handleComplete = () => {
    handleClose();
    navigate('/pos/tables');
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={loading ? undefined : handleClose}>
        <DialogContent className="max-w-lg bg-cream-card border-cream-border font-sans rounded-xl p-6">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-coffee">
              {step === 'select' && 'Chọn tiền mặt hoặc một tài khoản QR tĩnh.'}
              {step === 'processing' && 'Đang tạo đơn hàng...'}
              {step === 'transfer' && getPaymentMethodMeta(paymentMethod).label}
              {step === 'success' && 'Thanh toán hoàn tất'}
              {step === 'error' && 'Đã xảy ra lỗi'}
            </DialogTitle>
            <DialogDescription className="text-coffee-light">
              {step === 'select' && 'Chọn tiền mặt hoặc một tài khoản QR tĩnh.'}
              {step === 'processing' && 'Vui lòng chờ trong giây lát...'}
              {step === 'transfer' && 'Quét mã QR hoặc chuyển khoản theo thông tin tài khoản bên dưới.'}
              {step === 'success' && 'Giao dịch đã được ghi nhận thành công.'}
              {step === 'error' && 'Không thể xử lý giao dịch. Vui lòng thử lại.'}
            </DialogDescription>
          </DialogHeader>

          {/* Dialog Body Content */}
          <div className="py-2">
            {step === 'select' && (
              <div className="grid grid-cols-2 gap-3 w-full">
                <Button onClick={() => { setPaymentMethod('CASH'); handleCashPayment(); }} variant="outline" className="h-28 flex flex-col items-center justify-center border-cream-border hover:bg-cream/50 hover:border-coffee gap-2 rounded-xl">
                  <DollarSign className="h-7 w-7 text-emerald-700" />
                  <span className="font-bold text-xs text-coffee">{'Ti\u1ec1n m\u1eb7t'}</span>
                </Button>
                {activeQrAccounts.map(account => (
                  <Button key={account.id} onClick={() => handleTransferInit(account)} variant="outline" className="h-28 flex flex-col items-center justify-center border-cream-border hover:bg-cream/50 hover:border-coffee gap-2 rounded-xl">
                    <Building2 className="h-7 w-7 text-blue-600" />
                    <span className="font-bold text-xs text-coffee">{getPaymentMethodMeta(account.type).shortLabel}</span>
                  </Button>
                ))}
              </div>
            )}

            {step === 'processing' && (
              <div className="flex flex-col items-center justify-center py-8 space-y-2">
                <Loader2 className="h-10 w-10 animate-spin text-coffee" />
                <span className="text-xs text-coffee-light">Đang xử lý đơn hàng...</span>
              </div>
            )}

            {step === 'transfer' && (
              <TransferPaymentStep
                account={selectedPaymentAccount}
                amount={total}
                orderId={pendingOrder?.id}
                orderCode={pendingOrder?.orderCode}
                onSuccess={handleTransferSuccess}
                onCancel={() => setStep('select')}
              />
            )}

            {step === 'success' && (
              <div className="flex flex-col items-center justify-center space-y-4 py-4 text-center">
                <CheckCircle className="h-14 w-14 text-sage" />
                <div>
                  <h4 className="font-bold text-lg text-coffee">Giao dịch thành công!</h4>
                  <p className="text-xs text-coffee-light mt-1">
                    Đơn hàng #{successOrder?.orderCode || successOrder?.id} đã hoàn tất thanh toán.
                  </p>
                </div>
              </div>
            )}

            {step === 'error' && (
              <div className="text-center py-6 space-y-3">
                <p className="text-sm font-bold text-rust">Giao dịch thất bại hoặc đã bị từ chối.</p>
                <Button
                  onClick={() => setStep('select')}
                  className="bg-coffee hover:bg-coffee/90 text-cream font-medium py-1.5 px-4 rounded-lg text-xs"
                >
                  Thử lại
                </Button>
              </div>
            )}
          </div>

          {/* Dialog Footer Actions */}
          {step !== 'transfer' && (
            <DialogFooter className="flex sm:justify-between items-center w-full gap-2 border-t border-cream-border pt-4">
              {step === 'success' ? (
                <>
                  <Button
                    onClick={handlePrint}
                    variant="outline"
                    className="border-cream-border text-coffee hover:bg-cream-border/20 font-semibold text-xs"
                  >
                    <Printer className="h-4 w-4 mr-1.5" />
                    In hóa đơn
                  </Button>
                  <div className="flex gap-2">
                    <Button
                      onClick={handleClose}
                      variant="outline"
                      className="border-coffee text-coffee hover:bg-coffee/10 font-bold text-xs px-3"
                    >
                      {isCounterOrder ? 'T\u1ea1o \u0111\u01a1n ti\u1ebfp theo' : 'Gọi thêm món'}
                    </Button>
                    <Button
                      onClick={handleComplete}
                      className="bg-coffee hover:bg-coffee/90 text-cream font-bold text-xs px-4"
                    >
                      Về sơ đồ bàn
                    </Button>
                  </div>
                </>
              ) : (
                <Button
                  onClick={handleClose}
                  disabled={loading}
                  variant="outline"
                  className="w-full border-cream-border text-coffee hover:bg-cream-border/20 font-bold text-xs"
                >
                  Đóng
                </Button>
              )}
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>

      {/* Hidden K80 print component */}
      {successOrder && <PrintReceipt order={successOrder} />}
    </>
  );
}
