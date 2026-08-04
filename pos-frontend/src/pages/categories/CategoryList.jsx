import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from 'sonner';
import { formatApiError } from '../../lib/utils.js';
import { Plus, Pencil, Trash2, Folder, Package } from 'lucide-react';
import { useCategories, useCreateCategory, useUpdateCategory, useDeleteCategory } from '../../hooks/useCategories.js';
import { useProducts } from '../../hooks/useProducts.js';
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '../../components/ui/dialog.jsx';
import { Button } from '../../components/ui/button.jsx';
import { Input } from '../../components/ui/input.jsx';
import { Label } from '../../components/ui/label.jsx';

const categorySchema = z.object({
  name: z.string().trim().min(1, 'Tên danh mục không được để trống').max(100, 'Tên danh mục không được vượt quá 100 ký tự'),
  description: z.string().trim().optional(),
});

export default function CategoryList() {
  const { data: categories = [], isLoading } = useCategories();
  const { data: products = [] } = useProducts();
  const createCategoryMutation = useCreateCategory();
  const updateCategoryMutation = useUpdateCategory();
  const deleteCategoryMutation = useDeleteCategory();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [deletingCategory, setDeletingCategory] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: '',
      description: '',
    },
  });

  // Calculate active product count per category
  const activeProducts = Array.isArray(products) ? products : (products.data || []);
  const productCountMap = (Array.isArray(activeProducts) ? activeProducts : []).reduce((acc, p) => {
    if (p.categoryId) {
      acc[p.categoryId] = (acc[p.categoryId] || 0) + 1;
    }
    return acc;
  }, {});

  const handleOpenCreateModal = () => {
    setEditingCategory(null);
    reset({ name: '', description: '' });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (category) => {
    setEditingCategory(category);
    reset({
      name: category.name,
      description: category.description || '',
    });
    setIsModalOpen(true);
  };

  const onSubmit = async (data) => {
    try {
      if (editingCategory) {
        await updateCategoryMutation.mutateAsync({
          id: editingCategory.id,
          data,
        });
        toast.success('Cập nhật danh mục thành công.');
      } else {
        await createCategoryMutation.mutateAsync(data);
        toast.success('Tạo danh mục mới thành công.');
      }
      setIsModalOpen(false);
    } catch (error) {
      const errMsg = formatApiError(error, 'Có lỗi xảy ra khi lưu danh mục.');
      toast.error(errMsg);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingCategory) return;
    try {
      await deleteCategoryMutation.mutateAsync(deletingCategory.id);
      toast.success('Xóa danh mục thành công.');
      setDeletingCategory(null);
    } catch (error) {
      const errMsg = formatApiError(error, 'Không thể xóa danh mục này.');
      toast.error(errMsg);
      setDeletingCategory(null);
    }
  };

  const categoryList = Array.isArray(categories) ? categories : (categories.data || []);

  return (
    <div className="p-6 font-sans space-y-6 bg-cream min-h-screen">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-cream-card p-5 rounded-xl border border-cream-border shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-coffee/10 rounded-lg text-coffee">
            <Folder className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-coffee">Quản lý Danh mục</h1>
            <p className="text-sm text-coffee-light">Quản lý các nhóm danh mục sản phẩm trong cửa hàng</p>
          </div>
        </div>
        <Button onClick={handleOpenCreateModal} className="bg-coffee hover:bg-coffee/90 text-cream gap-2">
          <Plus className="w-4 h-4" />
          Thêm danh mục
        </Button>
      </div>

      {/* Category Table */}
      <div className="bg-cream-card rounded-xl border border-cream-border shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-coffee-light">Đang tải danh sách danh mục...</div>
        ) : categoryList.length === 0 ? (
          <div className="p-8 text-center text-coffee-light">Chưa có danh mục nào. Hãy thêm mới!</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-cream-border bg-cream/50 text-coffee font-semibold text-sm">
                  <th className="p-4">STT</th>
                  <th className="p-4">Tên danh mục</th>
                  <th className="p-4">Mô tả</th>
                  <th className="p-4 text-center">Số sản phẩm</th>
                  <th className="p-4 text-right">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-border text-sm text-coffee">
                {categoryList.map((cat, idx) => (
                  <tr key={cat.id} className="hover:bg-cream/30 transition-colors">
                    <td className="p-4 font-mono text-coffee-light">{idx + 1}</td>
                    <td className="p-4 font-medium text-coffee">{cat.name}</td>
                    <td className="p-4 text-coffee-light max-w-xs truncate">{cat.description || '—'}</td>
                    <td className="p-4 text-center">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-sage/20 text-sage-dark">
                        <Package className="w-3.5 h-3.5" />
                        {productCountMap[cat.id] || 0} sản phẩm
                      </span>
                    </td>
                    <td className="p-4 text-right space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenEditModal(cat)}
                        className="border-cream-border text-coffee hover:bg-cream hover:text-coffee"
                      >
                        <Pencil className="w-3.5 h-3.5 mr-1" /> Sửa
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setDeletingCategory(cat)}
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

      {/* Add / Edit Category Dialog */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="bg-cream-card border-cream-border sm:max-w-md font-sans">
          <DialogHeader>
            <DialogTitle className="text-coffee text-xl font-bold">
              {editingCategory ? 'Sửa danh mục sản phẩm' : 'Thêm danh mục sản phẩm'}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="name" className="text-coffee font-medium">Tên danh mục <span className="text-rust">*</span></Label>
              <Input
                id="name"
                placeholder="VD: Cà phê, Trà hoa quả..."
                {...register('name')}
                className="bg-cream border-cream-border focus-visible:ring-coffee"
              />
              {errors.name && <p className="text-xs text-rust font-medium">{errors.name.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="description" className="text-coffee font-medium">Mô tả danh mục</Label>
              <Input
                id="description"
                placeholder="Mô tả ngắn gọn về danh mục..."
                {...register('description')}
                className="bg-cream border-cream-border focus-visible:ring-coffee"
              />
              {errors.description && <p className="text-xs text-rust font-medium">{errors.description.message}</p>}
            </div>

            <DialogFooter className="pt-4 gap-2">
              <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} className="border-cream-border text-coffee">
                Hủy
              </Button>
              <Button
                type="submit"
                disabled={createCategoryMutation.isPending || updateCategoryMutation.isPending}
                className="bg-coffee hover:bg-coffee/90 text-cream"
              >
                {editingCategory ? 'Lưu thay đổi' : 'Tạo danh mục'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={!!deletingCategory}
        onClose={() => setDeletingCategory(null)}
        onConfirm={handleDeleteConfirm}
        title="Xác nhận xóa danh mục"
        description={`Bạn có chắc chắn muốn xóa danh mục "${deletingCategory?.name}" không? Hành động này sẽ chuyển trạng thái của danh mục sang xóa mềm.`}
        confirmText="Xóa danh mục"
        cancelText="Hủy"
        variant="danger"
      />
    </div>
  );
}
