import React, { useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useIngredients } from '../../hooks/useIngredients.js';
import { useStockAdjustments, useCreateStockAdjustment } from '../../hooks/useStock.js';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '../../components/ui/card.jsx';
import { Button } from '../../components/ui/button.jsx';
import { Input } from '../../components/ui/input.jsx';
import { Label } from '../../components/ui/label.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table.jsx';
import { toast } from 'sonner';
import { formatApiError } from '../../lib/utils.js';
import { ArrowLeft, Edit2, Calendar } from 'lucide-react';

const schema = z.object({
  ingredientId: z.string().min(1, 'Vui lòng chọn nguyên liệu'),
  delta: z.preprocess((val) => (val === '' ? undefined : Number(val)), 
    z.number({ invalid_type_error: 'Số lượng phải là số' })
     .refine(val => val !== 0, 'Số lượng điều chỉnh phải khác 0')
  ),
  reason: z.string().trim()
    .min(1, 'Lý do điều chỉnh không được để trống')
    .min(10, 'Lý do điều chỉnh phải chứa ít nhất 10 ký tự để giải trình rõ ràng')
});

export default function StockAdjustment() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryIngredientId = searchParams.get('ingredientId') || '';

  const { data: ingredients } = useIngredients();
  const { data: adjustments, isLoading: isAdjustmentsLoading } = useStockAdjustments();
  const createAdjustmentMutation = useCreateStockAdjustment();

  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      ingredientId: queryIngredientId,
      delta: '',
      reason: ''
    }
  });

  useEffect(() => {
    if (queryIngredientId) {
      setValue('ingredientId', queryIngredientId);
    }
  }, [queryIngredientId, setValue]);

  const onSubmit = (data) => {
    createAdjustmentMutation.mutate({
      ingredientId: Number(data.ingredientId),
      delta: data.delta,
      reason: data.reason
    }, {
      onSuccess: () => {
        toast.success('Điều chỉnh kho thành công!');
        reset({
          ingredientId: '',
          delta: '',
          reason: ''
        });
      },
      onError: (err) => {
        toast.error(formatApiError(err, 'Lỗi điều chỉnh tồn kho, vui lòng kiểm tra lại.'));
      }
    });
  };

  const formatNumber = (value) => {
    const formatted = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 3 }).format(Math.abs(value || 0));
    return value < 0 ? `-${formatted}` : `+${formatted}`;
  };

  const formatRawNumber = (value) => {
    return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 3 }).format(value || 0);
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Title block */}
      <div className="border-b border-cream-border pb-4 flex items-center gap-3">
        <Button
          variant="outline"
          size="icon"
          onClick={() => navigate('/ingredients')}
          className="h-8 w-8 border-cream-border text-coffee hover:bg-cream-border/20"
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h2 className="text-2xl font-bold text-coffee">Phiếu Điều chỉnh kho</h2>
          <p className="text-sm text-coffee-light mt-1">Điều chỉnh lượng tồn kho tăng/giảm do thất thoát hoặc sai lệch thực tế</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Form */}
        <Card className="lg:col-span-1 bg-cream-card border-cream-border rounded-xl shadow-sm h-fit">
          <CardHeader>
            <CardTitle className="text-base font-bold text-coffee flex items-center">
              <Edit2 className="h-4 w-4 mr-2 text-terracotta" /> Tạo phiếu điều chỉnh
            </CardTitle>
            <CardDescription className="text-xs text-coffee-light">
              Nhập delta âm để giảm tồn, delta dương để tăng tồn
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {/* Select Ingredient */}
              <div className="space-y-1.5">
                <Label htmlFor="ingredientId" className="text-xs font-semibold text-coffee-light">
                  Nguyên liệu <span className="text-rust">*</span>
                </Label>
                <select
                  id="ingredientId"
                  {...register('ingredientId')}
                  className="w-full h-10 px-3 rounded-md border border-cream-border bg-white text-coffee text-sm focus:outline-none focus:ring-1 focus:ring-coffee"
                >
                  <option value="">-- Chọn nguyên liệu --</option>
                  {ingredients?.map((ing) => (
                    <option key={ing.id} value={ing.id}>
                      {ing.name} ({ing.unit}) - Tồn: {formatRawNumber(ing.currentStock)}
                    </option>
                  ))}
                </select>
                {errors.ingredientId && (
                  <p className="text-xs text-rust font-semibold">{errors.ingredientId.message}</p>
                )}
              </div>

              {/* Delta (adjustment value) */}
              <div className="space-y-1.5">
                <Label htmlFor="delta" className="text-xs font-semibold text-coffee-light">
                  Số lượng điều chỉnh (Delta) <span className="text-rust">*</span>
                </Label>
                <Input
                  id="delta"
                  type="number"
                  step="any"
                  placeholder="Ví dụ: -2.5 (giảm 2.5) hoặc 3 (tăng 3)"
                  {...register('delta')}
                  className="bg-white border-cream-border text-coffee"
                />
                {errors.delta && (
                  <p className="text-xs text-rust font-semibold">{errors.delta.message}</p>
                )}
              </div>

              {/* Reason */}
              <div className="space-y-1.5">
                <Label htmlFor="reason" className="text-xs font-semibold text-coffee-light">
                  Lý do điều chỉnh <span className="text-rust">*</span>
                </Label>
                <Input
                  id="reason"
                  placeholder="Nhập lý do điều chỉnh (tối thiểu 10 ký tự)"
                  {...register('reason')}
                  className="bg-white border-cream-border text-coffee"
                />
                {errors.reason && (
                  <p className="text-xs text-rust font-semibold">{errors.reason.message}</p>
                )}
              </div>

              <Button
                type="submit"
                disabled={createAdjustmentMutation.isPending}
                className="w-full bg-coffee hover:bg-coffee-light text-cream font-bold mt-2"
              >
                {createAdjustmentMutation.isPending ? 'Đang xử lý...' : 'Xác nhận Điều chỉnh'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Right adjustments list */}
        <Card className="lg:col-span-2 bg-cream-card border-cream-border rounded-xl shadow-sm overflow-hidden">
          <CardHeader className="pb-3 border-b border-cream-border/30">
            <CardTitle className="text-base font-bold text-coffee flex items-center">
              <Calendar className="h-4 w-4 mr-2 text-terracotta" /> Lịch sử điều chỉnh gần đây
            </CardTitle>
            <CardDescription className="text-xs text-coffee-light">
              Danh sách các giao dịch điều chỉnh tồn kho
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {isAdjustmentsLoading ? (
              <div className="flex h-64 items-center justify-center text-coffee-light text-sm">
                Đang tải lịch sử điều chỉnh...
              </div>
            ) : !adjustments || adjustments.length === 0 ? (
              <div className="flex h-64 items-center justify-center text-coffee-light text-sm">
                Chưa có dữ liệu điều chỉnh tồn kho.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="bg-cream-border/10">
                    <TableRow className="border-cream-border hover:bg-transparent">
                      <TableHead className="text-coffee font-bold">Thời gian</TableHead>
                      <TableHead className="text-coffee font-bold">Nguyên liệu</TableHead>
                      <TableHead className="text-coffee font-bold text-right">Chênh lệch</TableHead>
                      <TableHead className="text-coffee font-bold">Lý do giải trình</TableHead>
                      <TableHead className="text-coffee font-bold">Người thực hiện</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {adjustments.slice(0, 10).map((item) => {
                      const isNegative = Number(item.delta) < 0;
                      return (
                        <TableRow key={item.id} className="border-cream-border hover:bg-cream/10">
                          <TableCell className="text-xs text-coffee-light whitespace-nowrap">
                            {new Date(item.createdAt).toLocaleString('vi-VN')}
                          </TableCell>
                          <TableCell className="text-xs font-bold text-coffee">
                            {item.ingredient?.name || `NL #${item.ingredientId}`}
                          </TableCell>
                          <TableCell className={`text-xs text-right font-bold ${isNegative ? 'text-rust' : 'text-coffee'}`}>
                            {formatNumber(item.delta)} {item.ingredient?.unit || ''}
                          </TableCell>
                          <TableCell className="text-xs text-coffee font-medium max-w-[200px] truncate">
                            {item.reason}
                          </TableCell>
                          <TableCell className="text-xs text-coffee-light">
                            {item.user?.name || `Nhân viên #${item.adjustedBy}`}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
