import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog.jsx';
import { Input } from '../../components/ui/input.jsx';
import { Button } from '../../components/ui/button.jsx';
import { Label } from '../../components/ui/label.jsx';

import { useCreateIngredient, useUpdateIngredient } from '../../hooks/useIngredients.js';
import { toast } from 'sonner';
import { formatApiError } from '../../lib/utils.js';


const ingredientSchema = z.object({
  name: z.string().min(1, 'Tên nguyên liệu không được để trống.').max(100, 'Tên không quá 100 ký tự.'),
  unit: z.string().min(1, 'Đơn vị tính không được để trống.').max(20, 'Đơn vị không quá 20 ký tự.'),
  minStock: z.coerce.number().min(0, 'Tồn tối thiểu phải lớn hơn hoặc bằng 0.'),
  costPerUnit: z.coerce.number().min(0, 'Đơn giá vốn phải lớn hơn hoặc bằng 0.')
});

export function IngredientFormModal({ isOpen, onClose, ingredient = null }) {
  const isEdit = Boolean(ingredient);
  const createMutation = useCreateIngredient();
  const updateMutation = useUpdateIngredient();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm({
    resolver: zodResolver(ingredientSchema),
    defaultValues: {
      name: '',
      unit: '',
      minStock: 0,
      costPerUnit: 0
    }
  });

  useEffect(() => {
    if (ingredient) {
      reset({
        name: ingredient.name || '',
        unit: ingredient.unit || '',
        minStock: ingredient.minStock ?? 0,
        costPerUnit: ingredient.costPerUnit ?? 0
      });
    } else {
      reset({
        name: '',
        unit: '',
        minStock: 0,
        costPerUnit: 0
      });
    }
  }, [ingredient, reset]);

  const onSubmit = async (data) => {
    try {
      if (isEdit) {
        await updateMutation.mutateAsync({ id: ingredient.id, data });
        toast.success('Cập nhật nguyên liệu thành công!');
      } else {
        await createMutation.mutateAsync(data);
        toast.success('Thêm nguyên liệu mới thành công!');
      }
      onClose();
    } catch (err) {
      toast.error(formatApiError(err, 'Lỗi khi lưu nguyên liệu.'));
    }
  };

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-cream-card border-cream-border font-sans sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-coffee">
            {isEdit ? 'Chỉnh sửa Nguyên liệu' : 'Thêm Nguyên liệu mới'}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <Label htmlFor="name" className="text-coffee font-medium">Tên nguyên liệu *</Label>
            <Input
              id="name"
              placeholder="VD: Cà phê rang xay, Sữa đặc..."
              {...register('name')}
              className="bg-cream border-cream-border"
            />
            {errors.name && <p className="text-xs text-rust font-medium">{errors.name.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="unit" className="text-coffee font-medium">Đơn vị tính cơ sở (g, ml, chai, cái, gói...) *</Label>
            <Input
              id="unit"
              placeholder="VD: g, ml, chai, cái"
              {...register('unit')}
              className="bg-cream border-cream-border"
            />
            {errors.unit && <p className="text-xs text-rust font-medium">{errors.unit.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="minStock" className="text-coffee font-medium">Tồn tối thiểu</Label>
              <Input
                id="minStock"
                type="number"
                step="any"
                {...register('minStock')}
                className="bg-cream border-cream-border"
              />
              {errors.minStock && <p className="text-xs text-rust font-medium">{errors.minStock.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="costPerUnit" className="text-coffee font-medium">Giá vốn ước tính (đ/đơn vị)</Label>
              <Input
                id="costPerUnit"
                type="number"
                step="any"
                {...register('costPerUnit')}
                className="bg-cream border-cream-border"
              />
              {errors.costPerUnit && <p className="text-xs text-rust font-medium">{errors.costPerUnit.message}</p>}
            </div>
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t border-cream-border">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting} className="border-cream-border text-coffee">
              Hủy
            </Button>
            <Button type="submit" disabled={isSubmitting} className="bg-coffee hover:bg-coffee/90 text-cream">
              {isEdit ? 'Lưu thay đổi' : 'Thêm mới'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

