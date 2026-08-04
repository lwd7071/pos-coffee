import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useProducts } from '../../hooks/useProducts.js';
import { useCategories } from '../../hooks/useCategories.js';
import { useCartStore } from '../../stores/cartStore.js';
import { couponApi } from '../../api/couponApi.js';
import { Button } from '../../components/ui/button.jsx';
import { Card, CardContent } from '../../components/ui/card.jsx';
import { Input } from '../../components/ui/input.jsx';
import { Plus, Minus, Trash2, ShoppingCart, ArrowLeft, Loader2, Ticket } from 'lucide-react';
import { toast } from 'sonner';
import { formatApiError } from '../../lib/utils.js';
import PaymentModal from '../../components/common/PaymentModal.jsx';
import { resolvePosOrderContext } from '../../domain/posOrderContext.js';

// Helper to get initials of product name
function getInitials(name) {
  if (!name) return 'POS';
  return name
    .split(' ')
    .map((word) => word[0])
    .join('')
    .toUpperCase();
}

export default function POSScreen() {
  const { tableId } = useParams();
  const navigate = useNavigate();
  const orderContext = resolvePosOrderContext(tableId);
  const cartKey = orderContext?.cartKey;

  // Cart state & actions
  const setTable = useCartStore((state) => state.setTable);
  const carts = useCartStore((state) => state.carts);
  const addItem = useCartStore((state) => state.addItem);
  const removeItem = useCartStore((state) => state.removeItem);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const applyCoupon = useCartStore((state) => state.applyCoupon);

  // Fetch API data
  const { data: categories, isLoading: isCatsLoading } = useCategories();
  const [selectedCatId, setSelectedCatId] = useState(null);
  const { data: products, isLoading: isProdsLoading } = useProducts(selectedCatId);

  // Local state
  const [couponCode, setCouponCode] = useState('');
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);

  // Initialize the table or counter cart from the validated route context.
  useEffect(() => {
    if (cartKey == null) {
      navigate('/pos/tables', { replace: true });
      return;
    }
    setTable(cartKey);
  }, [cartKey, navigate, setTable]);

  // Read current cart state
  const currentCart = (cartKey != null ? carts[cartKey] : null) || {
    items: [],
    couponCode: null,
    discountAmount: 0,
  };

  const subtotal = currentCart.items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const discount = currentCart.discountAmount || 0;
  const total = Math.max(0, subtotal - discount);

  // Set initial coupon input value if exists in store
  useEffect(() => {
    if (currentCart.couponCode) {
      setCouponCode(currentCart.couponCode);
    } else {
      setCouponCode('');
    }
  }, [currentCart.couponCode]);

  const handleValidateCoupon = async () => {
    if (!couponCode.trim()) return;
    setIsValidatingCoupon(true);
    try {
      const response = await couponApi.validateCoupon(couponCode, subtotal);
      // Backend returns successResponse(res, { coupon, discountAmount }, 'Mã giảm giá hợp lệ.')
      // axiosClient returns response.data directly -> { coupon, discountAmount }
      const { coupon, discountAmount } = response.data;
      
      applyCoupon({
        code: coupon.code,
        discountAmount: discountAmount,
      });
      toast.success(`Áp dụng mã ${coupon.code} thành công! Giảm ${discountAmount.toLocaleString('vi-VN')}đ`);
    } catch (error) {
      console.error(error);
      const msg = formatApiError(error, 'Mã giảm giá không hợp lệ.');
      toast.error(msg);
      // Reset coupon in store
      applyCoupon({ code: null, discountAmount: 0 });
      setCouponCode('');
    } finally {
      setIsValidatingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    applyCoupon({ code: null, discountAmount: 0 });
    setCouponCode('');
    toast.info('Đã hủy áp dụng mã giảm giá.');
  };

  if (!orderContext) return null;

  if (isCatsLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <span className="text-coffee font-sans font-medium animate-pulse">Đang tải danh mục...</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-88px)] space-y-4">
      {/* Back to tables header */}
      <div className="flex items-center justify-between border-b border-cream-border pb-3">
        <div className="flex items-center gap-3">
          <Button
            onClick={() => navigate('/pos/tables')}
            variant="outline"
            size="sm"
            className="border-cream-border text-coffee hover:bg-cream-border/30"
          >
            <ArrowLeft className="h-4 w-4 mr-1" />
            Trở về sơ đồ
          </Button>
          <div>
            <h2 className="text-xl font-bold text-coffee font-sans leading-none">
              {orderContext.isCounter ? 'Gọi món — Đơn mang đi tại quầy' : `Gọi món — Bàn ${tableId}`}
            </h2>
            <span className="text-[11px] text-coffee-light font-sans font-semibold uppercase tracking-wider">
              {orderContext.isCounter ? 'Đơn không gán bàn' : 'Trạng thái: Đang Order'}
            </span>
          </div>
        </div>
      </div>

      {/* Main Grid: Products vs Cart */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-10 gap-6 overflow-hidden">
        {/* Left Column: Categories + Products (Grid 6/10) */}
        <div className="lg:col-span-6 flex flex-col space-y-4 overflow-hidden h-full">
          {/* Categories Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
            <Button
              onClick={() => setSelectedCatId(null)}
              variant={selectedCatId === null ? 'default' : 'outline'}
              className={`font-sans font-semibold rounded-full text-xs py-1 px-4 transition-all ${
                selectedCatId === null
                  ? 'bg-coffee text-cream'
                  : 'border-cream-border text-coffee hover:bg-cream-border/20'
              }`}
            >
              Tất cả
            </Button>
            {categories &&
              categories.map((cat) => (
                <Button
                  key={cat.id}
                  onClick={() => setSelectedCatId(cat.id)}
                  variant={selectedCatId === cat.id ? 'default' : 'outline'}
                  className={`font-sans font-semibold rounded-full text-xs py-1 px-4 transition-all ${
                    selectedCatId === cat.id
                      ? 'bg-coffee text-cream'
                      : 'border-cream-border text-coffee hover:bg-cream-border/20'
                  }`}
                >
                  {cat.name}
                </Button>
              ))}
          </div>

          {/* Products Grid */}
          <div className="flex-1 overflow-y-auto pr-1">
            {isProdsLoading ? (
              <div className="flex h-full items-center justify-center">
                <span className="text-coffee font-sans font-medium animate-pulse">Đang tải sản phẩm...</span>
              </div>
            ) : products && products.length === 0 ? (
              <div className="flex h-full items-center justify-center text-center p-4">
                <span className="text-coffee-light font-sans">Không tìm thấy sản phẩm nào thuộc danh mục này.</span>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {products &&
                  products.map((prod) => (
                    <Card
                      key={prod.id}
                      onClick={() => addItem(prod)}
                      className="cursor-pointer border border-cream-border bg-cream-card rounded-xl overflow-hidden hover:shadow-md transition-shadow font-sans flex flex-col h-full"
                    >
                      {/* Product Image / Initials Placeholder */}
                      <div className="w-full h-28 relative">
                        {prod.imageUrl ? (
                          <img
                            src={prod.imageUrl}
                            alt={prod.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full bg-cream-border flex items-center justify-center text-coffee-light font-bold text-xl">
                            {getInitials(prod.name)}
                          </div>
                        )}
                      </div>

                      {/* Product details */}
                      <CardContent className="p-3 flex-1 flex flex-col justify-between">
                        <div>
                          <h4 className="font-bold text-coffee text-sm line-clamp-1">{prod.name}</h4>
                          <p className="text-[11px] text-coffee-light line-clamp-2 mt-0.5 leading-tight">
                            {prod.description}
                          </p>
                        </div>
                        <div className="mt-2 text-right">
                          <span className="text-xs font-bold text-terracotta">
                            {Number(prod.price).toLocaleString('vi-VN')}đ
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Cart Panel (Grid 4/10) */}
        <div className="lg:col-span-4 bg-cream-card border border-cream-border rounded-xl flex flex-col overflow-hidden h-full shadow-sm">
          {/* Cart Header */}
          <div className="p-4 border-b border-cream-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingCart className="h-5 w-5 text-coffee" />
              <h3 className="font-bold text-coffee font-sans">Chi tiết giỏ hàng</h3>
            </div>
            <span className="text-xs bg-coffee text-cream font-bold px-2 py-0.5 rounded-full">
              {currentCart.items.reduce((sum, item) => sum + item.quantity, 0)} món
            </span>
          </div>

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {currentCart.items.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center space-y-2 opacity-50 py-12">
                <ShoppingCart className="h-10 w-10 text-coffee-light" />
                <span className="text-xs text-coffee-light font-sans font-medium">Giỏ hàng đang trống</span>
              </div>
            ) : (
              currentCart.items.map((item) => (
                <div
                  key={item.productId}
                  className="flex items-center justify-between gap-3 p-3 bg-cream/40 border border-cream-border rounded-lg"
                >
                  <div className="flex-1">
                    <h5 className="font-bold text-xs text-coffee leading-tight font-sans">{item.name}</h5>
                    <span className="text-[10px] text-coffee-light font-sans">
                      {item.price.toLocaleString('vi-VN')}đ
                    </span>
                  </div>

                  {/* Quantity adjustments */}
                  <div className="flex items-center gap-1.5 bg-cream rounded-md p-0.5 border border-cream-border">
                    <Button
                      onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 text-coffee"
                    >
                      <Minus className="h-3 w-3" />
                    </Button>
                    <span className="text-xs font-bold text-coffee w-5 text-center font-mono">
                      {item.quantity}
                    </span>
                    <Button
                      onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 text-coffee"
                    >
                      <Plus className="h-3 w-3" />
                    </Button>
                  </div>

                  {/* Remove button */}
                  <Button
                    onClick={() => removeItem(item.productId)}
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-coffee-light hover:text-rust"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))
            )}
          </div>

          {/* Cart Pricing & Coupon Area */}
          <div className="p-4 border-t border-cream-border bg-cream/10 space-y-4">
            {/* Coupon Code Input */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Ticket className="absolute left-3 top-2.5 h-4 w-4 text-coffee-light" />
                <Input
                  placeholder="Nhập mã giảm giá..."
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  disabled={currentCart.items.length === 0 || isValidatingCoupon}
                  onKeyDown={(e) => e.key === 'Enter' && handleValidateCoupon()}
                  className="pl-9 border-cream-border focus:border-coffee focus:ring-coffee text-xs h-9 bg-white"
                />
              </div>
              {currentCart.couponCode ? (
                <Button
                  onClick={handleRemoveCoupon}
                  variant="outline"
                  size="sm"
                  className="border-rust text-rust hover:bg-rust hover:text-white text-xs h-9 font-sans"
                >
                  Hủy
                </Button>
              ) : (
                <Button
                  onClick={handleValidateCoupon}
                  disabled={currentCart.items.length === 0 || isValidatingCoupon || !couponCode.trim()}
                  className="bg-coffee hover:bg-coffee-light text-cream text-xs h-9 font-sans font-medium"
                >
                  {isValidatingCoupon ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    'Áp dụng'
                  )}
                </Button>
              )}
            </div>

            {/* Calculations breakdown */}
            <div className="space-y-1.5 text-xs font-sans text-coffee-light border-b border-cream-border pb-3">
              <div className="flex justify-between">
                <span>Tạm tính</span>
                <span className="font-semibold text-coffee">{subtotal.toLocaleString('vi-VN')}đ</span>
              </div>
              <div className="flex justify-between">
                <span>Khuyến mãi</span>
                <span className="font-semibold text-rust">
                  {discount > 0 ? `-${discount.toLocaleString('vi-VN')}đ` : '0đ'}
                </span>
              </div>
            </div>

            {/* Total display */}
            <div className="flex justify-between items-center pt-1 font-sans">
              <span className="text-sm font-bold text-coffee">Tổng cộng</span>
              <span className="text-lg font-bold text-terracotta">{total.toLocaleString('vi-VN')}đ</span>
            </div>

            {/* Checkout Button */}
            <Button
              onClick={() => setIsPaymentOpen(true)}
              disabled={currentCart.items.length === 0}
              className="w-full bg-coffee hover:bg-coffee-light text-cream font-bold py-2.5 rounded-lg transition-colors font-sans mt-2"
            >
              Thanh toán
            </Button>
          </div>
        </div>
      </div>

      {/* Payment Modal */}
      {isPaymentOpen && (
        <PaymentModal
          isOpen={isPaymentOpen}
          onClose={() => setIsPaymentOpen(false)}
          cartKey={orderContext.cartKey}
          tableId={orderContext.apiTableId}
          isCounterOrder={orderContext.isCounter}
          cart={currentCart}
          subtotal={subtotal}
          discount={discount}
          total={total}
        />
      )}
    </div>
  );
}
