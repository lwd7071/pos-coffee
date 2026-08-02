import React, { useState } from 'react';
import { Plus, Minus, ShoppingBag } from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../../components/ui/dialog.jsx';
import { Button } from '../../components/ui/button.jsx';
import { useCustomerCartStore } from '../../stores/customerCartStore.js';

export default function ProductDetailModal({ product, isOpen, onClose }) {
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  const addItem = useCustomerCartStore((state) => state.addItem);

  if (!product) return null;

  const handleAddToCart = () => {
    addItem(product, quantity, notes);
    toast.success(`Đã thêm ${quantity}x "${product.name}" vào giỏ hàng!`, {
      description: notes ? `Ghi chú: ${notes}` : undefined,
    });
    setQuantity(1);
    setNotes('');
    onClose();
  };

  const isOutOfStock = product.status === 'OUT_OF_STOCK' || product.status === 'DISCONTINUED';

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg bg-cream border-amber-900/10 p-0 overflow-hidden shadow-2xl">
        {/* Product Image Banner */}
        <div className="relative h-56 w-full bg-cream-dark flex items-center justify-center overflow-hidden">
          {product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="flex flex-col items-center justify-center text-coffee-light/60">
              <span className="text-4xl font-serif">☕</span>
              <span className="text-xs mt-1">Coffee POS</span>
            </div>
          )}
          {isOutOfStock && (
            <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center">
              <span className="bg-red-600 text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                Tạm hết hàng
              </span>
            </div>
          )}
        </div>

        {/* Content Details */}
        <div className="p-6 space-y-4">
          <DialogHeader>
            <div className="flex items-start justify-between">
              <div>
                <DialogTitle className="text-xl font-bold font-serif text-coffee">
                  {product.name}
                </DialogTitle>
                {product.category?.name && (
                  <span className="inline-block mt-1 text-xs font-medium text-rust bg-rust/10 px-2 py-0.5 rounded-full">
                    {product.category.name}
                  </span>
                )}
              </div>
              <span className="text-xl font-bold text-rust">
                {Number(product.price).toLocaleString('vi-VN')}đ
              </span>
            </div>
          </DialogHeader>

          {product.description && (
            <p className="text-sm text-coffee-light leading-relaxed bg-cream-dark/50 p-3 rounded-lg border border-amber-900/5">
              {product.description}
            </p>
          )}

          {/* Quantity Selector */}
          <div className="flex items-center justify-between pt-2">
            <span className="text-sm font-semibold text-coffee">Số lượng chọn</span>
            <div className="flex items-center space-x-3 bg-cream-dark/80 rounded-lg p-1 border border-amber-900/10">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-coffee hover:bg-cream"
                disabled={quantity <= 1 || isOutOfStock}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              >
                <Minus className="w-4 h-4" />
              </Button>
              <span className="w-8 text-center font-bold text-coffee">{quantity}</span>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-coffee hover:bg-cream"
                disabled={isOutOfStock}
                onClick={() => setQuantity((q) => q + 1)}
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Notes Input */}
          <div className="space-y-1.5 pt-2">
            <label className="text-sm font-semibold text-coffee">Ghi chú đặc biệt cho món</label>
            <input
              type="text"
              placeholder="VD: Ít đường, nhiều đá, đổi sữa dừa..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={isOutOfStock}
              className="w-full text-sm px-3.5 py-2 rounded-lg bg-white border border-amber-900/15 focus:outline-none focus:ring-2 focus:ring-rust/30 text-coffee placeholder:text-coffee-light/50"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <DialogFooter className="p-4 bg-cream-dark/40 border-t border-amber-900/10 flex items-center justify-between sm:justify-between">
          <div className="text-left">
            <span className="text-xs text-coffee-light">Tổng tạm tính</span>
            <div className="text-lg font-bold text-rust">
              {(Number(product.price) * quantity).toLocaleString('vi-VN')}đ
            </div>
          </div>

          <Button
            onClick={handleAddToCart}
            disabled={isOutOfStock}
            className="bg-rust hover:bg-rust-dark text-white font-semibold px-6 shadow-md"
          >
            <ShoppingBag className="w-4 h-4 mr-2" />
            Thêm vào giỏ hàng
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
