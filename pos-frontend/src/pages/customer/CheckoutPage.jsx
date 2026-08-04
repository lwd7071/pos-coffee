import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MapPin, Truck, Store, CreditCard, Banknote, QrCode, Plus, Check, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { formatApiError } from '../../lib/utils.js';
import { useCustomerCartStore } from '../../stores/customerCartStore.js';
import { useAuthStore } from '../../stores/authStore.js';
import { addressApi } from '../../api/addressApi.js';
import { orderApi } from '../../api/orderApi.js';
import { Button } from '../../components/ui/button.jsx';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../../components/ui/dialog.jsx';
import CustomerQueryError from '../../components/customer/CustomerQueryError.jsx';
import { useActivePaymentAccounts } from '../../hooks/usePaymentAccounts.js';
import { getPaymentMethodMeta } from '../../domain/paymentMethods.js';

const EMPTY_ADDRESSES = [];

export default function CheckoutPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);

  const {
    items,
    deliveryType,
    setDeliveryType,
    selectedAddressId,
    setSelectedAddressId,
    couponCode,
    discountAmount,
    paymentMethod,
    setPaymentMethod,
    getSubtotal,
    getTotal,
    clearCart,
  } = useCustomerCartStore();

  const [isNewAddressModalOpen, setIsNewAddressModalOpen] = useState(false);
  const [newAddressForm, setNewAddressForm] = useState({
    receiverName: user?.name || '',
    receiverPhone: user?.phone || '',
    province: 'TP. Hồ Chí Minh',
    district: 'Quận 1',
    ward: 'Phường Bến Nghé',
    addressDetail: '',
  });

  const subtotal = getSubtotal();
  const total = getTotal();
  const { data: activeQrAccounts = [], isFetched: qrAccountsFetched } = useActivePaymentAccounts();
  const selectedPaymentAccount = activeQrAccounts.find(account => account.type === paymentMethod) ?? null;

  useEffect(() => {
    if (qrAccountsFetched && paymentMethod !== 'CASH' && !selectedPaymentAccount) setPaymentMethod('CASH');
  }, [qrAccountsFetched, paymentMethod, selectedPaymentAccount, setPaymentMethod]);

  // Redirect if cart is empty or not logged in
  useEffect(() => {
    if (!user) {
      toast.info('Vui lòng đăng nhập để tiến hành đặt hàng.');
      navigate('/customer/login?redirect=/checkout');
    } else if (items.length === 0) {
      navigate('/cart');
    }
  }, [user, items, navigate]);

  // Fetch User Addresses
  const {
    data: addressResponse,
    isLoading: isAddressesLoading,
    isError: isAddressesError,
    error: addressesError,
    refetch: refetchAddresses,
  } = useQuery({
    queryKey: ['user-addresses'],
    queryFn: () => addressApi.getAddresses(),
    enabled: Boolean(user),
  });

  const addresses = addressResponse?.data ?? EMPTY_ADDRESSES;

  // Auto select default address if not set
  useEffect(() => {
    if (addresses.length > 0 && !selectedAddressId) {
      const defaultAddr = addresses.find((a) => a.isDefault) || addresses[0];
      setSelectedAddressId(defaultAddr.id);
    }
  }, [addresses, selectedAddressId, setSelectedAddressId]);


  // Mutation: Create New Address
  const createAddressMutation = useMutation({
    mutationFn: (data) => addressApi.createAddress(data),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['user-addresses'] });
      if (res.data?.id) {
        setSelectedAddressId(res.data.id);
      }
      setIsNewAddressModalOpen(false);
      toast.success('Thêm địa chỉ giao hàng thành công!');
    },
    onError: (err) => {
      toast.error(formatApiError(err, 'Không thể tạo địa chỉ mới.'));
    },
  });

  // Mutation: Submit Order
  const createOrderMutation = useMutation({
    mutationFn: (payload) => orderApi.createOrder(payload),
    onSuccess: (res) => {
      const createdOrder = res.data;
      clearCart();
      toast.success('Đặt hàng thành công!');
      navigate(`/order-success/${createdOrder.id}`);
    },
    onError: (err) => {
      toast.error(formatApiError(err, 'Đặt hàng không thành công. Vui lòng thử lại.'));
    },
  });

  const handleCreateAddress = (e) => {
    e.preventDefault();
    if (!newAddressForm.receiverName || !newAddressForm.receiverPhone || !newAddressForm.addressDetail) {
      toast.error('Vui lòng điền đầy đủ các thông tin địa chỉ.');
      return;
    }
    createAddressMutation.mutate(newAddressForm);
  };

  const handleConfirmOrder = () => {
    if (deliveryType === 'DELIVERY' && !selectedAddressId) {
      toast.error('Vui lòng chọn hoặc thêm địa chỉ nhận hàng.');
      return;
    }
    if (paymentMethod !== 'CASH' && !selectedPaymentAccount) {
      toast.error('Tài khoản QR không còn khả dụng. Vui lòng chọn lại.');
      return;
    }

    const payload = {
      orderType: 'ONLINE',
      fulfillmentType: deliveryType,
      paymentMethod,
      ...(selectedPaymentAccount && { paymentAccountId: selectedPaymentAccount.id }),
      items: items.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
        notes: item.notes || undefined,
      })),
      ...(deliveryType === 'DELIVERY' && { addressId: selectedAddressId }),
      ...(couponCode && { couponCode }),
    };

    createOrderMutation.mutate(payload);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      {/* Header */}
      <div className="flex items-center space-x-3">
        <button
          type="button"
          aria-label="Quay lại giỏ hàng"
          onClick={() => navigate('/cart')}
          className="p-2 rounded-xl bg-white text-coffee hover:bg-cream-dark border border-amber-900/10 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-2xl font-bold font-serif text-coffee">Xác Nhận Đặt Hàng</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Left Column: Delivery & Payment options */}
        <div className="md:col-span-2 space-y-6">
          {/* 1. Hình thức nhận hàng */}
          <div className="bg-white rounded-2xl p-6 border border-amber-900/10 shadow-xs space-y-4">
            <h2 className="font-bold text-coffee text-base font-serif flex items-center space-x-2 border-b border-amber-900/10 pb-3">
              <Truck className="w-5 h-5 text-rust" />
              <span>1. Hình Thức Nhận Hàng</span>
            </h2>

            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setDeliveryType('DELIVERY')}
                className={`p-4 rounded-xl border flex flex-col items-center justify-center text-center space-y-2 transition-all ${
                  deliveryType === 'DELIVERY'
                    ? 'border-rust bg-rust/5 text-rust font-bold shadow-xs'
                    : 'border-amber-900/15 bg-white text-coffee hover:bg-cream-dark'
                }`}
              >
                <Truck className="w-6 h-6" />
                <span className="text-sm">Giao Hàng Tận Nơi</span>
              </button>

              <button
                type="button"
                onClick={() => setDeliveryType('TAKEAWAY')}
                className={`p-4 rounded-xl border flex flex-col items-center justify-center text-center space-y-2 transition-all ${
                  deliveryType === 'TAKEAWAY'
                    ? 'border-rust bg-rust/5 text-rust font-bold shadow-xs'
                    : 'border-amber-900/15 bg-white text-coffee hover:bg-cream-dark'
                }`}
              >
                <Store className="w-6 h-6" />
                <span className="text-sm">Tự Đến Lấy Tại Quán</span>
              </button>
            </div>

            {/* Delivery Address selection */}
            {deliveryType === 'DELIVERY' ? (
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-coffee">Địa chỉ nhận hàng của bạn</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsNewAddressModalOpen(true)}
                    className="text-xs text-rust hover:text-rust-dark font-medium"
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" />
                    Thêm địa chỉ mới
                  </Button>
                </div>

                {isAddressesLoading ? (
                  <div className="h-20 bg-cream-dark animate-pulse rounded-xl" />
                ) : isAddressesError ? (
                  <CustomerQueryError
                    error={addressesError}
                    onRetry={refetchAddresses}
                    title="Không thể tải địa chỉ giao hàng"
                  />
                ) : addresses.length === 0 ? (
                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-center space-y-2">
                    <p className="text-sm text-coffee">Bạn chưa có địa chỉ giao hàng nào.</p>
                    <Button
                      size="sm"
                      onClick={() => setIsNewAddressModalOpen(true)}
                      className="bg-rust text-white text-xs"
                    >
                      Thêm Địa Chỉ Đầu Tiên
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {addresses.map((addr) => (
                      <div
                        key={addr.id}
                        onClick={() => setSelectedAddressId(addr.id)}
                        className={`p-3.5 rounded-xl border cursor-pointer flex items-start justify-between transition-all ${
                          selectedAddressId === addr.id
                            ? 'border-rust bg-rust/5 shadow-xs'
                            : 'border-amber-900/10 hover:border-amber-900/30'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center space-x-2">
                            <span className="font-bold text-coffee text-sm">{addr.receiverName}</span>
                            <span className="text-xs text-coffee-light">({addr.receiverPhone})</span>
                            {addr.isDefault && (
                              <span className="bg-amber-100 text-amber-800 text-[10px] px-2 py-0.5 rounded-full font-semibold">
                                Mặc định
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-coffee-light leading-relaxed">
                            {addr.addressDetail}, {addr.ward}, {addr.district}, {addr.province}
                          </p>
                        </div>
                        {selectedAddressId === addr.id && (
                          <div className="w-5 h-5 rounded-full bg-rust text-white flex items-center justify-center shrink-0 mt-1">
                            <Check className="w-3.5 h-3.5" />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-cream-dark/60 border border-amber-900/10 space-y-2 text-sm text-coffee">
                <div className="flex items-center space-x-2 font-bold text-rust">
                  <MapPin className="w-4 h-4" />
                  <span>Địa chỉ nhận hàng tại quán:</span>
                </div>
                <p className="text-xs text-coffee-light">
                  123 Đường Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh (Hotline: 1900 1234)
                </p>
              </div>
            )}
          </div>

          {/* 2. Phương thức thanh toán */}
          <div className="bg-white rounded-2xl p-6 border border-amber-900/10 shadow-xs space-y-4">
            <h2 className="font-bold text-coffee text-base font-serif flex items-center space-x-2 border-b border-amber-900/10 pb-3">
              <CreditCard className="w-5 h-5 text-rust" />
              <span>2. Phương Thức Thanh Toán</span>
            </h2>

            <div role="radiogroup" aria-label={'Phương thức thanh toán'} className="space-y-3">
              {[{ type: 'CASH', id: null }, ...activeQrAccounts].map((account) => {
                const method = account.type;
                const meta = getPaymentMethodMeta(method);
                return (
                  <label key={method} className={`p-4 rounded-xl border cursor-pointer flex items-center justify-between transition-all ${paymentMethod === method ? 'border-rust bg-rust/5 shadow-xs' : 'border-amber-900/10 hover:bg-cream-dark/30'}`}>
                    <input type="radio" name="payment-method" value={method} checked={paymentMethod === method} onChange={() => setPaymentMethod(method)} className="sr-only" />
                    <div className="flex items-center space-x-3">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${method === 'CASH' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}`}>
                        {method === 'CASH' ? <Banknote className="w-5 h-5" /> : <QrCode className="w-5 h-5" />}
                      </div>
                      <div>
                        <h4 className="font-bold text-coffee text-sm">{meta.label}</h4>
                        <p className="text-xs text-coffee-light">{method === 'CASH' ? 'Thanh toán khi nhận hàng' : 'Quét QR tĩnh; nhân viên xác nhận thủ công'}</p>
                      </div>
                    </div>
                    {paymentMethod === method && <Check className="w-5 h-5 text-rust font-bold" />}
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Order Summary */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-amber-900/10 shadow-xs space-y-4 sticky top-24">
            <h3 className="font-bold text-coffee text-base font-serif border-b border-amber-900/10 pb-3">
              Món Đã Chọn ({items.length})
            </h3>

            <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
              {items.map((item, idx) => (
                <div key={idx} className="flex justify-between text-xs text-coffee">
                  <div>
                    <span className="font-semibold">{item.quantity}x</span> {item.name}
                    {item.notes && <span className="block text-[10px] text-rust">({item.notes})</span>}
                  </div>
                  <span className="font-bold">{(item.price * item.quantity).toLocaleString('vi-VN')}đ</span>
                </div>
              ))}
            </div>

            <div className="border-t border-amber-900/10 pt-3 space-y-2 text-xs">
              <div className="flex justify-between text-coffee-light">
                <span>Tạm tính</span>
                <span>{subtotal.toLocaleString('vi-VN')}đ</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600 font-semibold">
                  <span>Mã giảm giá ({couponCode})</span>
                  <span>-{discountAmount.toLocaleString('vi-VN')}đ</span>
                </div>
              )}
              <div className="border-t border-amber-900/10 pt-3 flex justify-between items-baseline">
                <span className="font-bold text-sm text-coffee">Tổng cộng</span>
                <span className="text-xl font-bold text-rust">{total.toLocaleString('vi-VN')}đ</span>
              </div>
            </div>

            <Button
              onClick={handleConfirmOrder}
              disabled={createOrderMutation.isPending}
              className="w-full bg-rust hover:bg-rust-dark text-white font-bold py-3.5 text-base rounded-xl shadow-md transition-all"
            >
              {createOrderMutation.isPending ? 'Đang Xử Lý...' : 'Xác Nhận Đặt Hàng'}
            </Button>
          </div>
        </div>
      </div>

      {/* New Address Modal */}
      <Dialog open={isNewAddressModalOpen} onOpenChange={setIsNewAddressModalOpen}>
        <DialogContent className="sm:max-w-md bg-cream border-amber-900/10">
          <DialogHeader>
            <DialogTitle className="font-serif text-coffee text-lg">Thêm Địa Chỉ Giao Hàng Mới</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleCreateAddress} className="space-y-4 py-2">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-coffee">Tên người nhận</label>
              <input
                type="text"
                value={newAddressForm.receiverName}
                onChange={(e) => setNewAddressForm({ ...newAddressForm, receiverName: e.target.value })}
                className="w-full text-sm px-3 py-2 rounded-lg bg-white border border-amber-900/15 focus:outline-none focus:ring-2 focus:ring-rust/30 text-coffee"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-coffee">Số điện thoại nhận hàng</label>
              <input
                type="text"
                value={newAddressForm.receiverPhone}
                onChange={(e) => setNewAddressForm({ ...newAddressForm, receiverPhone: e.target.value })}
                className="w-full text-sm px-3 py-2 rounded-lg bg-white border border-amber-900/15 focus:outline-none focus:ring-2 focus:ring-rust/30 text-coffee"
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-coffee">Tỉnh/TP</label>
                <input
                  type="text"
                  value={newAddressForm.province}
                  onChange={(e) => setNewAddressForm({ ...newAddressForm, province: e.target.value })}
                  className="w-full text-xs px-2 py-1.5 rounded-lg bg-white border border-amber-900/15"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-coffee">Quận/Huyện</label>
                <input
                  type="text"
                  value={newAddressForm.district}
                  onChange={(e) => setNewAddressForm({ ...newAddressForm, district: e.target.value })}
                  className="w-full text-xs px-2 py-1.5 rounded-lg bg-white border border-amber-900/15"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-coffee">Phường/Xã</label>
                <input
                  type="text"
                  value={newAddressForm.ward}
                  onChange={(e) => setNewAddressForm({ ...newAddressForm, ward: e.target.value })}
                  className="w-full text-xs px-2 py-1.5 rounded-lg bg-white border border-amber-900/15"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-coffee">Địa chỉ chi tiết (Số nhà, tên đường)</label>
              <input
                type="text"
                placeholder="VD: 123 Nguyễn Huệ"
                value={newAddressForm.addressDetail}
                onChange={(e) => setNewAddressForm({ ...newAddressForm, addressDetail: e.target.value })}
                className="w-full text-sm px-3 py-2 rounded-lg bg-white border border-amber-900/15 focus:outline-none focus:ring-2 focus:ring-rust/30 text-coffee"
                required
              />
            </div>

            <DialogFooter className="pt-4">
              <Button type="button" variant="ghost" size="sm" onClick={() => setIsNewAddressModalOpen(false)}>
                Hủy
              </Button>
              <Button type="submit" size="sm" className="bg-rust text-white">
                Lưu Địa Chỉ
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
