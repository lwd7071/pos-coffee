import React, { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from 'sonner';
import { formatApiError } from '../../lib/utils.js';
import dayjs from 'dayjs';
import { Plus, Pencil, Trash2, Ticket } from 'lucide-react';
import { useCoupons, useCreateCoupon, useUpdateCoupon, useDeleteCoupon } from '../../hooks/useCoupons.js';
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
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

const couponSchema = z
  .object({
    code: z.string().trim().min(1, 'Mã giảm giá không được để trống').max(50, 'Tối đa 50 ký tự'),
    discountType: z.enum(['PERCENTAGE', 'FIXED'], { required_error: 'Vui lòng chọn loại giảm giá' }),
    discountValue: z.coerce.number().positive('Giá trị giảm giá phải là số dương'),
    minOrderValue: z.coerce.number().min(0, 'Giá trị đơn hàng tối thiểu không nhỏ hơn 0').default(0),
    maxDiscount: z.coerce.number().positive('Mức giảm tối đa phải là số dương').nullable().optional(),
    usageLimit: z.coerce.number().int().min(0, 'Giới hạn sử dụng không nhỏ hơn 0').default(0),
    startDate: z.string().min(1, 'Ngày bắt đầu không được để trống'),
    endDate: z.string().min(1, 'Ngày kết thúc không được để trống'),
    active: z.boolean().default(true),
  })
  .refine((data) => new Date(data.endDate) > new Date(data.startDate), {
    message: 'Ngày kết thúc phải sau ngày bắt đầu',
    path: ['endDate'],
  });

export default function CouponList() {
  const { data: couponsData = [], isLoading } = useCoupons();
  const createCouponMutation = useCreateCoupon();
  const updateCouponMutation = useUpdateCoupon();
  const deleteCouponMutation = useDeleteCoupon();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState(null);
  const [deletingCoupon, setDeletingCoupon] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(couponSchema),
    defaultValues: {
      code: '',
      discountType: 'PERCENTAGE',
      discountValue: '',
      minOrderValue: 0,
      maxDiscount: '',
      usageLimit: 0,
      startDate: dayjs().format('YYYY-MM-DDTHH:mm'),
      endDate: dayjs().add(30, 'day').format('YYYY-MM-DDTHH:mm'),
      active: true,
    },
  });

  const selectedDiscountType = useWatch({ control, name: 'discountType' });

  const handleOpenCreateModal = () => {
    setEditingCoupon(null);
    reset({
      code: '',
      discountType: 'PERCENTAGE',
      discountValue: '',
      minOrderValue: 0,
      maxDiscount: '',
      usageLimit: 0,
      startDate: dayjs().format('YYYY-MM-DDTHH:mm'),
      endDate: dayjs().add(30, 'day').format('YYYY-MM-DDTHH:mm'),
      active: true,
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (coupon) => {
    setEditingCoupon(coupon);
    reset({
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      minOrderValue: coupon.minOrderValue || 0,
      maxDiscount: coupon.maxDiscount || '',
      usageLimit: coupon.usageLimit || 0,
      startDate: dayjs(coupon.startDate).format('YYYY-MM-DDTHH:mm'),
      endDate: dayjs(coupon.endDate).format('YYYY-MM-DDTHH:mm'),
      active: coupon.active,
    });
    setIsModalOpen(true);
  };

  const onSubmit = async (data) => {
    try {
      const payload = {
        ...data,
        code: data.code.trim().toUpperCase(),
        maxDiscount: data.discountType === 'PERCENTAGE' && data.maxDiscount ? Number(data.maxDiscount) : null,
      };

      if (editingCoupon) {
        await updateCouponMutation.mutateAsync({
          id: editingCoupon.id,
          data: payload,
        });
        toast.success('Cập nhật mã giảm giá thành công.');
      } else {
        await createCouponMutation.mutateAsync(payload);
        toast.success('Tạo mã giảm giá mới thành công.');
      }
      setIsModalOpen(false);
    } catch (error) {
      const errMsg = formatApiError(error, 'Có lỗi xảy ra khi lưu mã giảm giá.');
      toast.error(errMsg);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingCoupon) return;
    try {
      await deleteCouponMutation.mutateAsync(deletingCoupon.id);
      toast.success('Xóa mã giảm giá thành công.');
      setDeletingCoupon(null);
    } catch (error) {
      const errMsg = formatApiError(error, 'Không thể xóa mã giảm giá này.');
      toast.error(errMsg);
      setDeletingCoupon(null);
    }
  };

  const couponList = Array.isArray(couponsData) ? couponsData : (couponsData.data || []);

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(val) || 0);
  };

  return (
    <div className="p-6 font-sans space-y-6 bg-cream min-h-screen">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-cream-card p-5 rounded-xl border border-cream-border shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-coffee/10 rounded-lg text-coffee">
            <Ticket className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-coffee">Quản lý Mã giảm giá</h1>
            <p className="text-sm text-coffee-light">Tạo và cấu hình các chương trình khuyến mãi cho khách hàng</p>
          </div>
        </div>
        <Button onClick={handleOpenCreateModal} className="bg-coffee hover:bg-coffee/90 text-cream gap-2">
          <Plus className="w-4 h-4" />
          Thêm mã giảm giá
        </Button>
      </div>

      {/* Coupon Table */}
      <div className="bg-cream-card rounded-xl border border-cream-border shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-coffee-light">Đang tải danh sách mã giảm giá...</div>
        ) : couponList.length === 0 ? (
          <div className="p-8 text-center text-coffee-light">Chưa có mã giảm giá nào. Hãy tạo mới!</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-cream-border bg-cream/50 text-coffee font-semibold text-sm">
                  <th className="p-4">Mã Coupon</th>
                  <th className="p-4">Loại giảm giá</th>
                  <th className="p-4">Mức giảm</th>
                  <th className="p-4">Đơn tối thiểu</th>
                  <th className="p-4">Lượt dùng (Đã/Tối đa)</th>
                  <th className="p-4">Thời gian hiệu lực</th>
                  <th className="p-4">Trạng thái</th>
                  <th className="p-4 text-right">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-border text-sm text-coffee">
                {couponList.map((coupon) => (
                  <tr key={coupon.id} className="hover:bg-cream/30 transition-colors">
                    <td className="p-4 font-mono font-bold text-coffee">{coupon.code}</td>
                    <td className="p-4">
                      <span className="inline-block px-2 py-0.5 rounded text-xs font-semibold bg-coffee/10 text-coffee">
                        {coupon.discountType === 'PERCENTAGE' ? 'Theo %' : 'Tiền cố định'}
                      </span>
                    </td>
                    <td className="p-4 font-bold text-terracotta">
                      {coupon.discountType === 'PERCENTAGE' ? (
                        <>
                          {coupon.discountValue}%
                          {coupon.maxDiscount && (
                            <span className="block text-[11px] text-coffee-light font-normal">
                              Trần tối đa: {formatCurrency(coupon.maxDiscount)}
                            </span>
                          )}
                        </>
                      ) : (
                        formatCurrency(coupon.discountValue)
                      )}
                    </td>
                    <td className="p-4 text-coffee-light font-medium">
                      {formatCurrency(coupon.minOrderValue)}
                    </td>
                    <td className="p-4 font-mono text-xs">
                      {coupon.usedCount} / {coupon.usageLimit > 0 ? coupon.usageLimit : '∞'}
                    </td>
                    <td className="p-4 text-xs text-coffee-light">
                      <div>Từ: {dayjs(coupon.startDate).format('DD/MM/YYYY HH:mm')}</div>
                      <div>Đến: {dayjs(coupon.endDate).format('DD/MM/YYYY HH:mm')}</div>
                    </td>
                    <td className="p-4">
                      <StatusBadge status={coupon.active ? 'ACTIVE' : 'INACTIVE'} type="product" />
                    </td>
                    <td className="p-4 text-right space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenEditModal(coupon)}
                        className="border-cream-border text-coffee hover:bg-cream hover:text-coffee"
                      >
                        <Pencil className="w-3.5 h-3.5 mr-1" /> Sửa
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setDeletingCoupon(coupon)}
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

      {/* Add / Edit Dialog */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="bg-cream-card border-cream-border sm:max-w-lg font-sans">
          <DialogHeader>
            <DialogTitle className="text-coffee text-xl font-bold">
              {editingCoupon ? 'Sửa mã giảm giá' : 'Tạo mã giảm giá mới'}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="code" className="text-coffee font-medium">Mã Coupon <span className="text-rust">*</span></Label>
                <Input
                  id="code"
                  placeholder="VD: KHUYENMAI10"
                  {...register('code')}
                  onInput={(e) => {
                    e.target.value = e.target.value.toUpperCase();
                  }}
                  className="bg-cream border-cream-border focus-visible:ring-coffee font-mono uppercase"
                />
                {errors.code && <p className="text-xs text-rust font-medium">{errors.code.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="discountType" className="text-coffee font-medium">Loại giảm giá <span className="text-rust">*</span></Label>
                <select
                  id="discountType"
                  {...register('discountType')}
                  className="w-full bg-cream border border-cream-border text-coffee text-sm rounded-md p-2.5 focus:outline-none focus:ring-1 focus:ring-coffee"
                >
                  <option value="PERCENTAGE">Phần trăm (%)</option>
                  <option value="FIXED">Số tiền cố định (VNĐ)</option>
                </select>
                {errors.discountType && <p className="text-xs text-rust font-medium">{errors.discountType.message}</p>}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="discountValue" className="text-coffee font-medium">
                  {selectedDiscountType === 'PERCENTAGE' ? 'Số phần trăm giảm (%)' : 'Số tiền giảm (VNĐ)'} <span className="text-rust">*</span>
                </Label>
                <Input
                  id="discountValue"
                  type="number"
                  placeholder={selectedDiscountType === 'PERCENTAGE' ? 'VD: 10' : 'VD: 20000'}
                  {...register('discountValue')}
                  className="bg-cream border-cream-border focus-visible:ring-coffee"
                />
                {errors.discountValue && <p className="text-xs text-rust font-medium">{errors.discountValue.message}</p>}
              </div>

              {selectedDiscountType === 'PERCENTAGE' ? (
                <div className="space-y-1.5">
                  <Label htmlFor="maxDiscount" className="text-coffee font-medium">Mức giảm tối đa (VNĐ)</Label>
                  <Input
                    id="maxDiscount"
                    type="number"
                    placeholder="VD: 50000 (để trống nếu không trần)"
                    {...register('maxDiscount')}
                    className="bg-cream border-cream-border focus-visible:ring-coffee"
                  />
                  {errors.maxDiscount && <p className="text-xs text-rust font-medium">{errors.maxDiscount.message}</p>}
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Label htmlFor="minOrderValue" className="text-coffee font-medium">Đơn hàng tối thiểu (VNĐ)</Label>
                  <Input
                    id="minOrderValue"
                    type="number"
                    placeholder="VD: 50000"
                    {...register('minOrderValue')}
                    className="bg-cream border-cream-border focus-visible:ring-coffee"
                  />
                  {errors.minOrderValue && <p className="text-xs text-rust font-medium">{errors.minOrderValue.message}</p>}
                </div>
              )}
            </div>

            {selectedDiscountType === 'PERCENTAGE' && (
              <div className="space-y-1.5">
                <Label htmlFor="minOrderValue" className="text-coffee font-medium">Đơn hàng tối thiểu (VNĐ)</Label>
                <Input
                  id="minOrderValue"
                  type="number"
                  placeholder="VD: 50000"
                  {...register('minOrderValue')}
                  className="bg-cream border-cream-border focus-visible:ring-coffee"
                />
                {errors.minOrderValue && <p className="text-xs text-rust font-medium">{errors.minOrderValue.message}</p>}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="usageLimit" className="text-coffee font-medium">Giới hạn số lượt dùng (0 = Không giới hạn)</Label>
              <Input
                id="usageLimit"
                type="number"
                placeholder="VD: 100"
                {...register('usageLimit')}
                className="bg-cream border-cream-border focus-visible:ring-coffee"
              />
              {errors.usageLimit && <p className="text-xs text-rust font-medium">{errors.usageLimit.message}</p>}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="startDate" className="text-coffee font-medium">Ngày bắt đầu <span className="text-rust">*</span></Label>
                <Input
                  id="startDate"
                  type="datetime-local"
                  {...register('startDate')}
                  className="bg-cream border-cream-border focus-visible:ring-coffee text-xs"
                />
                {errors.startDate && <p className="text-xs text-rust font-medium">{errors.startDate.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="endDate" className="text-coffee font-medium">Ngày kết thúc <span className="text-rust">*</span></Label>
                <Input
                  id="endDate"
                  type="datetime-local"
                  {...register('endDate')}
                  className="bg-cream border-cream-border focus-visible:ring-coffee text-xs"
                />
                {errors.endDate && <p className="text-xs text-rust font-medium">{errors.endDate.message}</p>}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <input
                id="active"
                type="checkbox"
                {...register('active')}
                className="w-4 h-4 text-coffee rounded border-cream-border focus:ring-coffee"
              />
              <Label htmlFor="active" className="text-coffee font-medium cursor-pointer">Kích hoạt mã giảm giá ngay</Label>
            </div>

            <DialogFooter className="pt-4 gap-2">
              <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} className="border-cream-border text-coffee">
                Hủy
              </Button>
              <Button
                type="submit"
                disabled={createCouponMutation.isPending || updateCouponMutation.isPending}
                className="bg-coffee hover:bg-coffee/90 text-cream"
              >
                {editingCoupon ? 'Lưu mã giảm giá' : 'Tạo mã mới'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={!!deletingCoupon}
        onClose={() => setDeletingCoupon(null)}
        onConfirm={handleDeleteConfirm}
        title="Xác nhận xóa mã giảm giá"
        description={`Bạn có chắc chắn muốn xóa vĩnh viễn mã giảm giá "${deletingCoupon?.code}" không?`}
        confirmText="Xóa vĩnh viễn"
        cancelText="Hủy"
        variant="danger"
      />
    </div>
  );
}
