import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trash2, Plus, Minus, ArrowLeft, ShoppingBag, Tag, Check, X } from 'lucide-react';
import { toast } from 'sonner';
import { formatApiError } from '../../lib/utils.js';
import { useCustomerCartStore } from '../../stores/customerCartStore.js';
import { useAuthStore } from '../../stores/authStore.js';
import { couponApi } from '../../api/couponApi.js';
import { Button } from '../../components/ui/button.jsx';
import { getFulfillmentLabel } from '../../domain/orderFulfillment.js';

export default function CartPage() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);

  const {
    items,
    deliveryType,
    updateQuantity,
    removeItem,
    clearCart,
    couponCode,
    discountAmount,
    applyCoupon,
    removeCoupon,
    getSubtotal,
    getTotal,
  } = useCustomerCartStore();

  const [inputCoupon, setInputCoupon] = useState('');
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);

  const subtotal = getSubtotal();
  const total = getTotal();

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!inputCoupon.trim()) return;

    if (!user) {
      toast.error('Vui lòng đăng nhập để áp dụng mã giảm giá!');
      navigate('/customer/login');
      return;
    }

    setIsValidatingCoupon(true);
    try {
      const res = await couponApi.validateCoupon(inputCoupon.trim(), subtotal);
      if (res.success && res.data) {
        const discount = res.data.discountAmount || 0;
        applyCoupon({ code: inputCoupon.trim().toUpperCase(), discountAmount: discount });
        toast.success(`Áp dụng mã ${inputCoupon.toUpperCase()} thành công! Giảm ${Number(discount).toLocaleString('vi-VN')}đ`);
        setInputCoupon('');
      } else {
        toast.error(res.message || 'Mã giảm giá không hợp lệ.');
      }
    } catch (error) {
      toast.error(formatApiError(error, 'Lỗi khi kiểm tra mã giảm giá.'));
    } finally {
      setIsValidatingCoupon(false);
    }
  };

  const handleProceedToCheckout = () => {
    if (items.length === 0) return;
    if (!user) {
      toast.info('Vui lòng đăng nhập trước khi tiến hành thanh toán.');
      navigate('/customer/login?redirect=/checkout');
      return;
    }
    navigate('/checkout');
  };

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto py-16 text-center space-y-6">
        <div className="w-24 h-24 rounded-full bg-cream-dark/80 mx-auto flex items-center justify-center text-coffee-light/50 border border-amber-900/10">
          <ShoppingBag className="w-12 h-12" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-bold font-serif text-coffee">Giỏ Hàng Của Bạn Đang Trống</h2>
          <p className="text-sm text-coffee-light">
            Hãy khám phá các món cà phê đậm đà và bánh ngọt thơm ngon trong thực đơn của chúng tôi!
          </p>
        </div>
        <Button
          onClick={() => navigate('/menu')}
          className="bg-rust hover:bg-rust-dark text-white font-semibold px-8 py-2.5 rounded-xl shadow-md"
        >
          Khám Phá Thực Đơn Ngay
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <button
            onClick={() => navigate('/menu')}
            className="p-2 rounded-xl bg-white text-coffee hover:bg-cream-dark border border-amber-900/10 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-2xl font-bold font-serif text-coffee">Giỏ Hàng Của Tôi ({items.length} món)</h1>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            if (window.confirm('Bạn có chắc chắn muốn xóa toàn bộ giỏ hàng?')) {
              clearCart();
              toast.info('Đã làm trống giỏ hàng.');
            }
          }}
          className="text-xs text-red-600 hover:text-red-700 hover:bg-red-50"
        >
          Xóa toàn bộ
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Cart Items List */}
        <div className="lg:col-span-2 space-y-4">
          {items.map((item, index) => (
            <div
              key={`${item.productId}-${item.notes || index}`}
              className="bg-white rounded-2xl p-4 sm:p-5 border border-amber-900/10 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-center space-x-4">
                <div className="w-16 h-16 rounded-xl bg-cream-dark shrink-0 overflow-hidden border border-amber-900/5">
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-coffee-light/40">
                      <ShoppingBag className="w-6 h-6" />
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <h3 className="font-bold text-coffee text-base">{item.name}</h3>
                  {item.notes && (
                    <p className="text-xs text-rust bg-rust/5 px-2 py-0.5 rounded-md inline-block">
                      Ghi chú: {item.notes}
                    </p>
                  )}
                  <div className="text-sm font-semibold text-rust">
                    {Number(item.price).toLocaleString('vi-VN')}đ
                  </div>
                </div>
              </div>

              {/* Quantity Controls & Delete */}
              <div className="flex items-center justify-between sm:justify-end space-x-4 pt-2 sm:pt-0 border-t sm:border-t-0 border-amber-900/5">
                <div className="flex items-center space-x-2 bg-cream-dark rounded-lg p-1 border border-amber-900/10">
                  <button
                    onClick={() => updateQuantity(item.productId, item.quantity - 1, item.notes)}
                    className="p-1 text-coffee hover:bg-white rounded-md transition-colors"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-6 text-center font-bold text-sm text-coffee">{item.quantity}</span>
                  <button
                    onClick={() => updateQuantity(item.productId, item.quantity + 1, item.notes)}
                    className="p-1 text-coffee hover:bg-white rounded-md transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <div className="text-right min-w-[80px]">
                  <span className="font-bold text-coffee block text-sm">
                    {(Number(item.price) * item.quantity).toLocaleString('vi-VN')}đ
                  </span>
                </div>

                <button
                  onClick={() => removeItem(item.productId, item.notes)}
                  className="p-2 text-coffee-light hover:text-red-600 transition-colors"
                  title="Xóa món"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Order Summary & Coupon Section */}
        <div className="space-y-6">
          {/* Coupon Box */}
          <div className="bg-white rounded-2xl p-5 border border-amber-900/10 shadow-xs space-y-4">
            <div className="flex items-center space-x-2 text-coffee font-bold text-sm">
              <Tag className="w-4 h-4 text-rust" />
              <span>Mã Giảm Giá (Coupon)</span>
            </div>

            {couponCode ? (
              <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 p-3 rounded-xl">
                <div>
                  <div className="flex items-center space-x-1.5 text-emerald-800 font-bold text-sm">
                    <Check className="w-4 h-4" />
                    <span>{couponCode}</span>
                  </div>
                  <p className="text-xs text-emerald-600 mt-0.5">
                    Đã giảm -{Number(discountAmount).toLocaleString('vi-VN')}đ
                  </p>
                </div>
                <button
                  onClick={removeCoupon}
                  className="p-1 text-emerald-800 hover:text-red-600 transition-colors"
                  title="Gỡ mã giảm giá"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <form onSubmit={handleApplyCoupon} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Nhập mã coupon..."
                  value={inputCoupon}
                  onChange={(e) => setInputCoupon(e.target.value.toUpperCase())}
                  className="flex-1 text-sm px-3.5 py-2 rounded-xl bg-cream-dark/50 border border-amber-900/15 focus:outline-none focus:ring-2 focus:ring-rust/30 text-coffee uppercase"
                />
                <Button
                  type="submit"
                  disabled={isValidatingCoupon || !inputCoupon.trim()}
                  className="bg-rust hover:bg-rust-dark text-white font-semibold text-xs px-4"
                >
                  Áp dụng
                </Button>
              </form>
            )}
          </div>

          {/* Payment Summary Box */}
          <div className="bg-white rounded-2xl p-6 border border-amber-900/10 shadow-xs space-y-4">
            <h3 className="font-bold text-coffee text-base font-serif border-b border-amber-900/10 pb-3">
              Tóm Tắt Đơn Hàng
            </h3>

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between text-coffee-light">
                <span>Tạm tính ({items.length} món)</span>
                <span className="font-semibold text-coffee">{subtotal.toLocaleString('vi-VN')}đ</span>
              </div>

              <div className="flex justify-between text-coffee-light">
                <span>Hình thức nhận</span>
                <span className="font-semibold text-coffee">
                  {getFulfillmentLabel({ fulfillmentType: deliveryType })}
                </span>
              </div>

              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600 font-medium">
                  <span>Giảm giá mã coupon</span>
                  <span>-{discountAmount.toLocaleString('vi-VN')}đ</span>
                </div>
              )}

              <div className="border-t border-amber-900/10 pt-3 flex justify-between items-baseline">
                <span className="font-bold text-coffee">Tổng thanh toán</span>
                <span className="text-xl font-bold text-rust">{total.toLocaleString('vi-VN')}đ</span>
              </div>
            </div>

            <Button
              onClick={handleProceedToCheckout}
              className="w-full bg-rust hover:bg-rust-dark text-white font-bold py-3 text-base rounded-xl shadow-md transition-all mt-4"
            >
              Tiến Hành Đặt Hàng
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
