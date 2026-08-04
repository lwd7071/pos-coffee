import React, { useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useIngredients } from '../../hooks/useIngredients.js';
import { useStockImports, useCreateStockImport } from '../../hooks/useStock.js';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '../../components/ui/card.jsx';
import { Button } from '../../components/ui/button.jsx';
import { Input } from '../../components/ui/input.jsx';
import { Label } from '../../components/ui/label.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table.jsx';
import { toast } from 'sonner';
import { formatApiError } from '../../lib/utils.js';
import { ArrowLeft, Plus, Calendar } from 'lucide-react';

const schema = z.object({
  ingredientId: z.string().min(1, 'Vui lòng chọn nguyên liệu'),
  quantity: z.preprocess((val) => (val === '' ? undefined : Number(val)), 
    z.number({ invalid_type_error: 'Số lượng phải là số' })
     .positive('Số lượng phải là số dương lớn hơn 0')
  ),
  costPerUnit: z.preprocess((val) => (val === '' ? undefined : Number(val)), 
    z.number({ invalid_type_error: 'Đơn giá phải là số' })
     .positive('Đơn giá phải là số dương lớn hơn 0')
  ),
  supplier: z.string().max(150, 'Tên nhà cung cấp tối đa 150 ký tự').optional()
});

export default function StockImport() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryIngredientId = searchParams.get('ingredientId') || '';

  const { data: ingredients } = useIngredients();
  const { data: imports, isLoading: isImportsLoading } = useStockImports();
  const createImportMutation = useCreateStockImport();

  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      ingredientId: queryIngredientId,
      quantity: '',
      costPerUnit: '',
      supplier: ''
    }
  });

  // Prefill when query changes or ingredients load
  useEffect(() => {
    if (queryIngredientId) {
      setValue('ingredientId', queryIngredientId);
      // Prefill cost per unit if available
      const ing = ingredients?.find(i => i.id === Number(queryIngredientId));
      if (ing?.costPerUnit) {
        setValue('costPerUnit', Number(ing.costPerUnit));
      }
    }
  }, [queryIngredientId, ingredients, setValue]);

  const onSubmit = (data) => {
    createImportMutation.mutate({
      ingredientId: Number(data.ingredientId),
      quantity: data.quantity,
      costPerUnit: data.costPerUnit,
      supplier: data.supplier || null
    }, {
      onSuccess: () => {
        toast.success('Nhập kho nguyên liệu thành công!');
        reset({
          ingredientId: '',
          quantity: '',
          costPerUnit: '',
          supplier: ''
        });
      },
      onError: (err) => {
        toast.error(formatApiError(err, 'Lỗi nhập kho, vui lòng thử lại.'));
      }
    });
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value || 0);
  };

  const formatNumber = (value) => {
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
          <h2 className="text-2xl font-bold text-coffee">Phiếu Nhập kho</h2>
          <p className="text-sm text-coffee-light mt-1">Lập phiếu nhập thêm nguyên liệu vào kho</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Side: Create Form */}
        <Card className="lg:col-span-1 bg-cream-card border-cream-border rounded-xl shadow-sm h-fit">
          <CardHeader>
            <CardTitle className="text-base font-bold text-coffee flex items-center">
              <Plus className="h-4 w-4 mr-2 text-terracotta" /> Tạo phiếu nhập mới
            </CardTitle>
            <CardDescription className="text-xs text-coffee-light">
              Điền đầy đủ thông tin để cộng thêm tồn kho nguyên liệu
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
                  onChange={(e) => {
                    const ing = ingredients?.find(i => i.id === Number(e.target.value));
                    if (ing?.costPerUnit) {
                      setValue('costPerUnit', Number(ing.costPerUnit));
                    }
                  }}
                  className="w-full h-10 px-3 rounded-md border border-cream-border bg-white text-coffee text-sm focus:outline-none focus:ring-1 focus:ring-coffee"
                >
                  <option value="">-- Chọn nguyên liệu --</option>
                  {ingredients?.map((ing) => (
                    <option key={ing.id} value={ing.id}>
                      {ing.name} ({ing.unit}) - Tồn: {formatNumber(ing.currentStock)}
                    </option>
                  ))}
                </select>
                {errors.ingredientId && (
                  <p className="text-xs text-rust font-semibold">{errors.ingredientId.message}</p>
                )}
              </div>

              {/* Quantity & Packaging Conversion Helper */}
              <div className="space-y-2 border border-cream-border/60 bg-cream/30 p-3 rounded-lg">
                <div className="flex justify-between items-center">
                  <Label htmlFor="quantity" className="text-xs font-semibold text-coffee-light">
                    Số lượng nhập (Đơn vị cơ sở) <span className="text-rust">*</span>
                  </Label>
                </div>
                <Input
                  id="quantity"
                  type="number"
                  step="any"
                  placeholder="Ví dụ: 10000 (g), 50 (chai)..."
                  {...register('quantity')}
                  className="bg-white border-cream-border text-coffee"
                />

                {/* Packaging Calculator Accordion/Helper */}
                <div className="pt-2 border-t border-cream-border/30 text-xs space-y-2">
                  <span className="font-bold text-coffee flex items-center gap-1 text-[11px]">
                    💡 Công cụ quy đổi bao bì (Tùy chọn):
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-[10px] text-coffee-light">Số lượng thực tế (Thùng/Bao):</span>
                      <Input
                        type="number"
                        placeholder="VD: 2 (bao)"
                        className="h-8 text-xs bg-white"
                        onChange={(e) => {
                          const count = Number(e.target.value) || 0;
                          const size = Number(document.getElementById('packSizeInput')?.value) || 0;
                          if (count > 0 && size > 0) setValue('quantity', count * size);
                        }}
                        id="packCountInput"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] text-coffee-light">Định lượng 1 bao:</span>
                      <Input
                        type="number"
                        placeholder="VD: 5000 (g)"
                        className="h-8 text-xs bg-white"
                        onChange={(e) => {
                          const size = Number(e.target.value) || 0;
                          const count = Number(document.getElementById('packCountInput')?.value) || 0;
                          if (count > 0 && size > 0) setValue('quantity', count * size);
                        }}
                        id="packSizeInput"
                      />
                    </div>
                  </div>
                </div>

                {errors.quantity && (
                  <p className="text-xs text-rust font-semibold">{errors.quantity.message}</p>
                )}
              </div>


              {/* Cost Per Unit */}
              <div className="space-y-1.5">
                <Label htmlFor="costPerUnit" className="text-xs font-semibold text-coffee-light">
                  Đơn giá nhập (đ/đơn vị) <span className="text-rust">*</span>
                </Label>
                <Input
                  id="costPerUnit"
                  type="number"
                  placeholder="Ví dụ: 15000"
                  {...register('costPerUnit')}
                  className="bg-white border-cream-border text-coffee text-terracotta font-bold"
                />
                {errors.costPerUnit && (
                  <p className="text-xs text-rust font-semibold">{errors.costPerUnit.message}</p>
                )}
              </div>

              {/* Supplier */}
              <div className="space-y-1.5">
                <Label htmlFor="supplier" className="text-xs font-semibold text-coffee-light">
                  Nhà cung cấp
                </Label>
                <Input
                  id="supplier"
                  placeholder="Tên nhà cung cấp (tùy chọn)"
                  {...register('supplier')}
                  className="bg-white border-cream-border text-coffee"
                />
                {errors.supplier && (
                  <p className="text-xs text-rust font-semibold">{errors.supplier.message}</p>
                )}
              </div>

              <Button
                type="submit"
                disabled={createImportMutation.isPending}
                className="w-full bg-coffee hover:bg-coffee-light text-cream font-bold mt-2"
              >
                {createImportMutation.isPending ? 'Đang xử lý...' : 'Xác nhận Nhập kho'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Right Side: Recent Imports List */}
        <Card className="lg:col-span-2 bg-cream-card border-cream-border rounded-xl shadow-sm overflow-hidden">
          <CardHeader className="pb-3 border-b border-cream-border/30">
            <CardTitle className="text-base font-bold text-coffee flex items-center">
              <Calendar className="h-4 w-4 mr-2 text-terracotta" /> Lịch sử nhập kho gần đây
            </CardTitle>
            <CardDescription className="text-xs text-coffee-light">
              Danh sách các phiếu nhập kho đã thực hiện
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {isImportsLoading ? (
              <div className="flex h-64 items-center justify-center text-coffee-light text-sm">
                Đang tải lịch sử nhập kho...
              </div>
            ) : !imports || imports.length === 0 ? (
              <div className="flex h-64 items-center justify-center text-coffee-light text-sm">
                Chưa có dữ liệu nhập kho nào.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="bg-cream-border/10">
                    <TableRow className="border-cream-border hover:bg-transparent">
                      <TableHead className="text-coffee font-bold">Thời gian</TableHead>
                      <TableHead className="text-coffee font-bold">Nguyên liệu</TableHead>
                      <TableHead className="text-coffee font-bold text-right">SL nhập</TableHead>
                      <TableHead className="text-coffee font-bold text-right">Đơn giá</TableHead>
                      <TableHead className="text-coffee font-bold text-right">Tổng tiền</TableHead>
                      <TableHead className="text-coffee font-bold">Nhà cung cấp</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {imports.slice(0, 10).map((item) => (
                      <TableRow key={item.id} className="border-cream-border hover:bg-cream/10">
                        <TableCell className="text-xs text-coffee-light whitespace-nowrap">
                          {new Date(item.importedAt).toLocaleString('vi-VN')}
                        </TableCell>
                        <TableCell className="text-xs font-bold text-coffee">
                          {item.ingredient?.name || `NL #${item.ingredientId}`}
                        </TableCell>
                        <TableCell className="text-xs text-right font-medium text-coffee">
                          {formatNumber(item.quantity)} {item.ingredient?.unit || ''}
                        </TableCell>
                        <TableCell className="text-xs text-right text-terracotta font-semibold">
                          {formatCurrency(item.costPerUnit)}
                        </TableCell>
                        <TableCell className="text-xs text-right text-terracotta font-bold">
                          {formatCurrency(item.totalCost)}
                        </TableCell>
                        <TableCell className="text-xs text-coffee-light max-w-[120px] truncate">
                          {item.supplier || 'N/A'}
                        </TableCell>
                      </TableRow>
                    ))}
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
