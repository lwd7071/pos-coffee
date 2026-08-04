import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { formatApiError } from '../../lib/utils.js';
import { Plus, Pencil, Trash2, Package, Search, Filter } from 'lucide-react';
import { useProducts, useDeleteProduct } from '../../hooks/useProducts.js';
import { useCategories } from '../../hooks/useCategories.js';
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { Button } from '../../components/ui/button.jsx';
import { Input } from '../../components/ui/input.jsx';

export default function ProductList() {
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState('');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [deletingProduct, setDeletingProduct] = useState(null);

  const { data: categoriesData = [] } = useCategories();
  const categories = Array.isArray(categoriesData) ? categoriesData : (categoriesData.data || []);

  const queryParams = { limit: 100 };
  if (selectedCategory) queryParams.categoryId = selectedCategory;
  if (searchKeyword) queryParams.search = searchKeyword;

  const { data: productsData = [], isLoading } = useProducts(queryParams);
  const deleteProductMutation = useDeleteProduct();

  const products = Array.isArray(productsData) ? productsData : (productsData.data || []);

  const handleDeleteConfirm = async () => {
    if (!deletingProduct) return;
    try {
      await deleteProductMutation.mutateAsync(deletingProduct.id);
      toast.success('Xóa sản phẩm thành công (chuyển sang Ngừng kinh doanh).');
      setDeletingProduct(null);
    } catch (error) {
      const errMsg = formatApiError(error, 'Có lỗi xảy ra khi xóa sản phẩm.');
      toast.error(errMsg);
      setDeletingProduct(null);
    }
  };

  const getProductInitials = (name) => {
    if (!name) return 'SP';
    const words = name.trim().split(' ');
    if (words.length === 1) return words[0].substring(0, 2).toUpperCase();
    return (words[0][0] + words[words.length - 1][0]).toUpperCase();
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(price) || 0);
  };

  return (
    <div className="p-6 font-sans space-y-6 bg-cream min-h-screen">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-cream-card p-5 rounded-xl border border-cream-border shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-coffee/10 rounded-lg text-coffee">
            <Package className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-coffee">Quản lý Sản phẩm</h1>
            <p className="text-sm text-coffee-light">Danh sách thực đơn, cập nhật giá và hình ảnh sản phẩm</p>
          </div>
        </div>
        <Button onClick={() => navigate('/products/new')} className="bg-coffee hover:bg-coffee/90 text-cream gap-2">
          <Plus className="w-4 h-4" />
          Thêm sản phẩm
        </Button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row gap-4 bg-cream-card p-4 rounded-xl border border-cream-border shadow-sm">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-coffee-light" />
          <Input
            placeholder="Tìm kiếm sản phẩm theo tên..."
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            className="pl-9 bg-cream border-cream-border focus-visible:ring-coffee"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-coffee-light" />
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-cream border border-cream-border text-coffee text-sm rounded-md px-3 py-2 focus:outline-none focus:ring-1 focus:ring-coffee"
          >
            <option value="">Tất cả danh mục</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Product Table */}
      <div className="bg-cream-card rounded-xl border border-cream-border shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-coffee-light">Đang tải danh sách sản phẩm...</div>
        ) : products.length === 0 ? (
          <div className="p-8 text-center text-coffee-light">Không tìm thấy sản phẩm phù hợp.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-cream-border bg-cream/50 text-coffee font-semibold text-sm">
                  <th className="p-4">Ảnh</th>
                  <th className="p-4">Tên sản phẩm</th>
                  <th className="p-4">Danh mục</th>
                  <th className="p-4">Giá bán</th>
                  <th className="p-4">Trạng thái</th>
                  <th className="p-4 text-right">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-border text-sm text-coffee">
                {products.map((product) => (
                  <tr key={product.id} className="hover:bg-cream/30 transition-colors">
                    <td className="p-4">
                      {product.imageUrl ? (
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="w-12 h-12 rounded-lg object-cover border border-cream-border"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-lg bg-cream-border text-coffee font-bold text-xs flex items-center justify-center border border-cream-border">
                          {getProductInitials(product.name)}
                        </div>
                      )}
                    </td>
                    <td className="p-4">
                      <div className="font-semibold text-coffee">{product.name}</div>
                      <div className="text-xs text-coffee-light truncate max-w-xs">{product.description || '—'}</div>
                    </td>
                    <td className="p-4 font-medium text-coffee-light">
                      {product.category?.name || 'Chưa phân loại'}
                    </td>
                    <td className="p-4 font-bold text-terracotta">
                      {formatPrice(product.price)}
                    </td>
                    <td className="p-4">
                      <StatusBadge status={product.status} type="product" />
                    </td>
                    <td className="p-4 text-right space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigate(`/products/edit/${product.id}`)}
                        className="border-cream-border text-coffee hover:bg-cream hover:text-coffee"
                      >
                        <Pencil className="w-3.5 h-3.5 mr-1" /> Sửa
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setDeletingProduct(product)}
                        className="border-rust/30 text-rust hover:bg-rust hover:text-white"
                      >
                        <Trash2 className="w-3.5 h-3.5 mr-1" /> Xóa
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete Product Confirm Dialog */}
      <ConfirmDialog
        isOpen={!!deletingProduct}
        onClose={() => setDeletingProduct(null)}
        onConfirm={handleDeleteConfirm}
        title="Xác nhận xóa sản phẩm"
        description={`Bạn có chắc chắn muốn xóa sản phẩm "${deletingProduct?.name}"? Trạng thái sản phẩm sẽ chuyển sang Ngừng kinh doanh (DISCONTINUED).`}
        confirmText="Xóa sản phẩm"
        cancelText="Hủy"
        variant="danger"
      />
    </div>
  );
}
