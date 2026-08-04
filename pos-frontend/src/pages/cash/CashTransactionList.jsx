import React from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { 
  useCashTransactions, 
  useCreateCashTransaction, 
  useCashSummary, 
  useExpenseCategories 
} from '../../hooks/useCash.js';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '../../components/ui/card.jsx';
import { Button } from '../../components/ui/button.jsx';
import { Input } from '../../components/ui/input.jsx';
import { Label } from '../../components/ui/label.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table.jsx';
import { toast } from 'sonner';
import { formatApiError } from '../../lib/utils.js';
import { ArrowDownLeft, ArrowUpRight, Coins, Plus, Calendar } from 'lucide-react';
import { Badge } from '../../components/ui/badge.jsx';
import { getPaymentMethodMeta } from '../../domain/paymentMethods.js';

const schema = z.object({
  type: z.enum(['INCOME', 'EXPENSE'], { required_error: 'Vui lòng chọn loại giao dịch' }),
  paymentMethod: z.enum(['CASH', 'BANKING', 'MOMO', 'VNPAY'], { required_error: 'Vui lòng chọn phương thức' }),
  amount: z.preprocess((val) => (val === '' ? undefined : Number(val)), 
    z.number({ invalid_type_error: 'Số tiền phải là số' })
     .positive('Số tiền phải là số dương lớn hơn 0')
  ),
  description: z.string().trim()
    .min(1, 'Nội dung không được để trống')
    .min(10, 'Nội dung giao dịch phải chứa ít nhất 10 ký tự giải trình'),
  expenseCategoryId: z.string().optional()
});

export default function CashTransactionList() {
  const { data: transactions, isLoading: isTxLoading } = useCashTransactions();
  const { data: summary, isLoading: isSummaryLoading } = useCashSummary();
  const { data: categories } = useExpenseCategories();
  const createTxMutation = useCreateCashTransaction();

  const { register, handleSubmit, reset, control, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      type: 'EXPENSE',
      paymentMethod: 'CASH',
      amount: '',
      description: '',
      expenseCategoryId: ''
    }
  });

  const transactionType = useWatch({
    control,
    name: 'type'
  });

  const onSubmit = (data) => {
    const payload = {
      type: data.type,
      paymentMethod: data.paymentMethod,
      amount: data.amount,
      description: data.description,
      expenseCategoryId: data.type === 'EXPENSE' && data.expenseCategoryId ? Number(data.expenseCategoryId) : null
    };

    createTxMutation.mutate(payload, {
      onSuccess: () => {
        toast.success('Tạo giao dịch thu/chi thành công!');
        reset({
          type: 'EXPENSE',
          paymentMethod: 'CASH',
          amount: '',
          description: '',
          expenseCategoryId: ''
        });
      },
      onError: (err) => {
        toast.error(formatApiError(err, 'Lỗi tạo giao dịch, vui lòng thử lại.'));
      }
    });
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value || 0);
  };

  const getMethodLabel = method => getPaymentMethodMeta(method).label;

  return (
    <div className="space-y-6 font-sans">
      {/* Title block */}
      <div className="border-b border-cream-border pb-4">
        <h2 className="text-2xl font-bold text-coffee">Sổ quỹ thu chi</h2>
        <p className="text-sm text-coffee-light mt-1">Lập và xem nhật ký giao dịch thu chi thủ công và tự động của nhà hàng</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Total Income */}
        <Card className="bg-cream-card border-cream-border rounded-xl shadow-sm">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-coffee-light">Tổng Thu (Tháng này)</span>
              <h3 className="text-xl font-bold text-terracotta">
                {isSummaryLoading ? '...' : formatCurrency(summary?.totalIncome)}
              </h3>
            </div>
            <div className="h-10 w-10 bg-sage/20 rounded-full flex items-center justify-center text-coffee">
              <ArrowUpRight className="h-5 w-5 text-emerald-600" />
            </div>
          </CardContent>
        </Card>

        {/* Total Expense */}
        <Card className="bg-cream-card border-cream-border rounded-xl shadow-sm">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-coffee-light">Tổng Chi (Tháng này)</span>
              <h3 className="text-xl font-bold text-terracotta">
                {isSummaryLoading ? '...' : formatCurrency(summary?.totalExpense)}
              </h3>
            </div>
            <div className="h-10 w-10 bg-rust/10 rounded-full flex items-center justify-center text-rust">
              <ArrowDownLeft className="h-5 w-5 text-rust" />
            </div>
          </CardContent>
        </Card>

        {/* Net Profit */}
        <Card className="bg-cream-card border-cream-border rounded-xl shadow-sm">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-coffee-light">Lợi nhuận ròng</span>
              <h3 className="text-xl font-bold text-terracotta">
                {isSummaryLoading ? '...' : formatCurrency(summary?.netProfit)}
              </h3>
            </div>
            <div className="h-10 w-10 bg-amber/10 rounded-full flex items-center justify-center text-amber">
              <Coins className="h-5 w-5 text-amber-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Side: Create form */}
        <Card className="lg:col-span-1 bg-cream-card border-cream-border rounded-xl shadow-sm h-fit">
          <CardHeader>
            <CardTitle className="text-base font-bold text-coffee flex items-center">
              <Plus className="h-4 w-4 mr-2 text-terracotta" /> Tạo giao dịch quỹ
            </CardTitle>
            <CardDescription className="text-xs text-coffee-light">
              Ghi nhận thủ công khoản thu hoặc chi của quán
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {/* Type Selection */}
              <div className="space-y-1.5">
                <Label htmlFor="type" className="text-xs font-semibold text-coffee-light">
                  Loại giao dịch <span className="text-rust">*</span>
                </Label>
                <select
                  id="type"
                  {...register('type')}
                  className="w-full h-10 px-3 rounded-md border border-cream-border bg-white text-coffee text-sm focus:outline-none focus:ring-1 focus:ring-coffee"
                >
                  <option value="EXPENSE">Chi quỹ (EXPENSE)</option>
                  <option value="INCOME">Thu quỹ (INCOME)</option>
                </select>
                {errors.type && (
                  <p className="text-xs text-rust font-semibold">{errors.type.message}</p>
                )}
              </div>

              {/* Payment Method */}
              <div className="space-y-1.5">
                <Label htmlFor="paymentMethod" className="text-xs font-semibold text-coffee-light">
                  Phương thức thanh toán <span className="text-rust">*</span>
                </Label>
                <select
                  id="paymentMethod"
                  {...register('paymentMethod')}
                  className="w-full h-10 px-3 rounded-md border border-cream-border bg-white text-coffee text-sm focus:outline-none focus:ring-1 focus:ring-coffee"
                >
                  <option value="CASH">Tiền mặt (CASH)</option>
                  <option value="BANKING">Chuyển khoản (BANKING)</option>
                  <option value="MOMO">{'MoMo QR t\u0129nh (MOMO)'}</option>
                  <option value="VNPAY">{'VNPay QR t\u0129nh (VNPAY)'}</option>
                </select>
                {errors.paymentMethod && (
                  <p className="text-xs text-rust font-semibold">{errors.paymentMethod.message}</p>
                )}
              </div>

              {/* Expense Category (Only for EXPENSE) */}
              {transactionType === 'EXPENSE' && (
                <div className="space-y-1.5">
                  <Label htmlFor="expenseCategoryId" className="text-xs font-semibold text-coffee-light">
                    Danh mục chi phí
                  </Label>
                  <select
                    id="expenseCategoryId"
                    {...register('expenseCategoryId')}
                    className="w-full h-10 px-3 rounded-md border border-cream-border bg-white text-coffee text-sm focus:outline-none focus:ring-1 focus:ring-coffee"
                  >
                    <option value="">-- Chọn danh mục chi (tùy chọn) --</option>
                    {categories?.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                  {errors.expenseCategoryId && (
                    <p className="text-xs text-rust font-semibold">{errors.expenseCategoryId.message}</p>
                  )}
                </div>
              )}

              {/* Amount */}
              <div className="space-y-1.5">
                <Label htmlFor="amount" className="text-xs font-semibold text-coffee-light">
                  Số tiền (VND) <span className="text-rust">*</span>
                </Label>
                <Input
                  id="amount"
                  type="number"
                  placeholder="Ví dụ: 100000"
                  {...register('amount')}
                  className="bg-white border-cream-border text-coffee text-terracotta font-bold"
                />
                {errors.amount && (
                  <p className="text-xs text-rust font-semibold">{errors.amount.message}</p>
                )}
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <Label htmlFor="description" className="text-xs font-semibold text-coffee-light">
                  Nội dung giải trình <span className="text-rust">*</span>
                </Label>
                <Input
                  id="description"
                  placeholder="Nội dung giải trình chi tiết (tối thiểu 10 ký tự)"
                  {...register('description')}
                  className="bg-white border-cream-border text-coffee"
                />
                {errors.description && (
                  <p className="text-xs text-rust font-semibold">{errors.description.message}</p>
                )}
              </div>

              <Button
                type="submit"
                disabled={createTxMutation.isPending}
                className="w-full bg-coffee hover:bg-coffee-light text-cream font-bold mt-2"
              >
                {createTxMutation.isPending ? 'Đang tạo...' : 'Ghi nhận Giao dịch'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Right Side: Ledger list */}
        <Card className="lg:col-span-2 bg-cream-card border-cream-border rounded-xl shadow-sm overflow-hidden">
          <CardHeader className="pb-3 border-b border-cream-border/30">
            <CardTitle className="text-base font-bold text-coffee flex items-center">
              <Calendar className="h-4 w-4 mr-2 text-terracotta" /> Lịch sử sổ quỹ chi tiết
            </CardTitle>
            <CardDescription className="text-xs text-coffee-light">
              Nhật ký toàn bộ các khoản thu chi phát sinh của quán
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {isTxLoading ? (
              <div className="flex h-64 items-center justify-center text-coffee-light text-sm">
                Đang tải nhật ký sổ quỹ...
              </div>
            ) : !transactions || transactions.length === 0 ? (
              <div className="flex h-64 items-center justify-center text-coffee-light text-sm">
                Chưa có giao dịch quỹ nào phát sinh.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="bg-cream-border/10">
                    <TableRow className="border-cream-border hover:bg-transparent">
                      <TableHead className="text-coffee font-bold">Thời gian</TableHead>
                      <TableHead className="text-coffee font-bold text-center">Loại</TableHead>
                      <TableHead className="text-coffee font-bold text-right">Số tiền</TableHead>
                      <TableHead className="text-coffee font-bold">Hình thức</TableHead>
                      <TableHead className="text-coffee font-bold">Nội dung</TableHead>
                      <TableHead className="text-coffee font-bold">Phân loại chi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {transactions.slice().reverse().map((item) => {
                      const isIncome = item.type === 'INCOME';
                      return (
                        <TableRow key={item.id} className="border-cream-border hover:bg-cream/10">
                          <TableCell className="text-xs text-coffee-light whitespace-nowrap">
                            {new Date(item.createdAt).toLocaleString('vi-VN')}
                          </TableCell>
                          <TableCell className="text-center py-2">
                            {isIncome ? (
                              <Badge className="bg-emerald-100 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 text-[10px] font-bold px-1.5 py-0">
                                Thu
                              </Badge>
                            ) : (
                              <Badge className="bg-red-100 text-red-800 border border-red-200 hover:bg-red-100 text-[10px] font-bold px-1.5 py-0">
                                Chi
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className={`text-xs text-right font-bold text-terracotta whitespace-nowrap`}>
                            {isIncome ? '+' : '-'}{formatCurrency(item.amount)}
                          </TableCell>
                          <TableCell className="text-xs text-coffee font-medium">
                            {getMethodLabel(item.paymentMethod)}
                          </TableCell>
                          <TableCell className="text-xs text-coffee max-w-[180px] truncate" title={item.description}>
                            {item.description}
                          </TableCell>
                          <TableCell className="text-xs text-coffee-light">
                            {item.expenseCategory?.name || (item.referenceType === 'ORDER' ? 'Từ đơn hàng' : 'Khác')}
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
