import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, ShoppingBag, Coffee, Sparkles } from 'lucide-react';
import { productApi } from '../../api/productApi.js';
import { categoryApi } from '../../api/categoryApi.js';
import ProductDetailModal from './ProductDetailModal.jsx';
import { Button } from '../../components/ui/button.jsx';
import CustomerQueryError from '../../components/customer/CustomerQueryError.jsx';
import { useCustomerCartStore } from '../../stores/customerCartStore.js';
import { toast } from 'sonner';

export default function MenuList() {
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeModalProduct, setActiveModalProduct] = useState(null);

  const addItem = useCustomerCartStore((state) => state.addItem);

  // Fetch categories (Public API)
  const { data: categoryResponse } = useQuery({
    queryKey: ['public-categories'],
    queryFn: () => categoryApi.getCategories(),
  });

  // Fetch products (Public API)
  const {
    data: productResponse,
    isLoading: isProductsLoading,
    isError: isProductsError,
    error: productsError,
    refetch: refetchProducts,
  } = useQuery({
    queryKey: ['public-products', selectedCategory, searchQuery],
    queryFn: () =>
      productApi.getProducts({
        ...(selectedCategory && { categoryId: selectedCategory }),
        ...(searchQuery && { search: searchQuery }),
        limit: 100,
      }),
  });

  const categories = categoryResponse?.data || [];
  const products = productResponse?.data || [];

  const handleQuickAdd = (e, product) => {
    e.stopPropagation();
    if (product.status === 'OUT_OF_STOCK' || product.status === 'DISCONTINUED') {
      toast.error('Sản phẩm hiện đang tạm hết hàng!');
      return;
    }
    addItem(product, 1, '');
    toast.success(`Đã thêm 1x "${product.name}" vào giỏ hàng!`);
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Hero Banner Header */}
      <div className="relative rounded-3xl bg-gradient-to-r from-coffee via-rust to-rust-dark p-8 sm:p-12 text-cream overflow-hidden shadow-xl">
        <div className="absolute right-0 top-0 opacity-10 transform translate-x-8 -translate-y-8 pointer-events-none">
          <Coffee className="w-96 h-96" />
        </div>
        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="inline-flex items-center space-x-2 bg-cream/10 backdrop-blur-md px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-wide">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Thực Đơn Tươi Mới Mỗi Ngày</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-bold font-serif leading-tight">
            Thưởng Thức Hương Vị <br /> Đậm Đà Chuẩn Gu
          </h1>
          <p className="text-sm sm:text-base text-cream-light/90 font-light">
            Đặt đồ uống và bánh ngọt trực tuyến dễ dàng. Giao hàng tận nơi nhanh chóng hoặc nhận tại cửa hàng.
          </p>
        </div>
      </div>

      {/* Filter & Search Bar Section */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Search Input */}
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-coffee-light/60" />
            <input
              type="text"
              placeholder="Tìm kiếm sản phẩm..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-amber-900/15 focus:outline-none focus:ring-2 focus:ring-rust/30 text-sm text-coffee placeholder:text-coffee-light/50 shadow-xs"
            />
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center space-x-2 overflow-x-auto w-full md:w-auto pb-2 md:pb-0 no-scrollbar">
            <button
              onClick={() => setSelectedCategory(null)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all shrink-0 ${
                selectedCategory === null
                  ? 'bg-rust text-white shadow-md'
                  : 'bg-white text-coffee hover:bg-cream-dark border border-amber-900/10'
              }`}
            >
              Tất Cả ({products.length})
            </button>

            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all shrink-0 ${
                  selectedCategory === cat.id
                    ? 'bg-rust text-white shadow-md'
                    : 'bg-white text-coffee hover:bg-cream-dark border border-amber-900/10'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Products Grid Section */}
      {isProductsLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <div
              key={n}
              className="h-72 rounded-2xl bg-cream-dark/60 animate-pulse border border-amber-900/5"
            />
          ))}
        </div>
      ) : isProductsError ? (
        <CustomerQueryError
          error={productsError}
          onRetry={() => refetchProducts()}
          title="Không thể tải thực đơn"
        />
      ) : products.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border border-amber-900/10 space-y-3">
          <Coffee className="w-12 h-12 text-coffee-light/40 mx-auto" />
          <h3 className="text-lg font-semibold text-coffee">Không tìm thấy sản phẩm nào</h3>
          <p className="text-sm text-coffee-light">
            Vui lòng thử tìm kiếm tên sản phẩm khác hoặc chọn danh mục khác.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {products.map((product) => {
            const isOutOfStock =
              product.status === 'OUT_OF_STOCK' || product.status === 'DISCONTINUED';

            return (
              <div
                key={product.id}
                role="button"
                tabIndex={0}
                aria-label={`Xem chi tiết ${product.name}`}
                onClick={() => setActiveModalProduct(product)}
                onKeyDown={(event) => {
                  if (
                    event.target === event.currentTarget &&
                    (event.key === 'Enter' || event.key === ' ')
                  ) {
                    event.preventDefault();
                    setActiveModalProduct(product);
                  }
                }}
                className="group bg-white rounded-2xl border border-amber-900/10 overflow-hidden shadow-xs hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rust transition-all duration-300 flex flex-col cursor-pointer transform hover:-translate-y-1"
              >
                {/* Product Image */}
                <div className="relative h-48 w-full bg-cream-dark overflow-hidden">
                  {product.imageUrl ? (
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-coffee-light/40">
                      <Coffee className="w-10 h-10" />
                    </div>
                  )}

                  {/* Badges */}
                  <div className="absolute top-3 left-3 flex flex-col gap-1">
                    {product.category?.name && (
                      <span className="bg-coffee/80 backdrop-blur-xs text-cream text-[10px] font-semibold px-2.5 py-1 rounded-full uppercase tracking-wider shadow-xs">
                        {product.category.name}
                      </span>
                    )}
                  </div>

                  {isOutOfStock && (
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center">
                      <span className="bg-red-600 text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                        Hết hàng
                      </span>
                    </div>
                  )}
                </div>

                {/* Card Body */}
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <h3 className="font-bold text-coffee text-base group-hover:text-rust transition-colors line-clamp-1">
                      {product.name}
                    </h3>
                    {product.description && (
                      <p className="text-xs text-coffee-light line-clamp-2 mt-1">
                        {product.description}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-amber-900/5">
                    <div>
                      <span className="text-xs text-coffee-light block">Giá bán</span>
                      <span className="text-base font-bold text-rust">
                        {Number(product.price).toLocaleString('vi-VN')}đ
                      </span>
                    </div>

                    <Button
                      size="sm"
                      disabled={isOutOfStock}
                      onClick={(e) => handleQuickAdd(e, product)}
                      className="bg-rust/10 hover:bg-rust text-rust hover:text-white rounded-xl transition-all"
                    >
                      <ShoppingBag className="w-4 h-4 mr-1" />
                      Thêm
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Product Detail Modal */}
      {activeModalProduct && (
        <ProductDetailModal
          product={activeModalProduct}
          isOpen={Boolean(activeModalProduct)}
          onClose={() => setActiveModalProduct(null)}
        />
      )}
    </div>
  );
}
