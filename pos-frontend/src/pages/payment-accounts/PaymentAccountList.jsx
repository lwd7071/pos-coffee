import React, { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from 'sonner';
import { formatApiError } from '../../lib/utils.js';
import { Plus, Pencil, Trash2, CreditCard, Upload, QrCode, CheckCircle2, XCircle } from 'lucide-react';
import { usePaymentAccounts, useCreatePaymentAccount, useUpdatePaymentAccount, useDeletePaymentAccount } from '../../hooks/usePaymentAccounts.js';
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
import { getPaymentMethodMeta, isQrPaymentMethod, SUPPORTED_PAYMENT_METHODS } from '../../domain/paymentMethods.js';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const paymentAccountSchema = z.object({
  type: z.enum(['CASH', 'BANKING', 'MOMO', 'VNPAY'], { required_error: 'Vui lòng chọn loại tài khoản' }),
  accountName: z.string().trim().min(1, 'Tên chủ tài khoản hoặc mô tả không được để trống').max(100),
  accountNumber: z.string().trim().optional(),
  bankName: z.string().trim().optional(),
  isActive: z.boolean().default(true),
}).superRefine((data, ctx) => {
  if (isQrPaymentMethod(data.type) && !data.accountNumber) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: getPaymentMethodMeta(data.type).accountNumberLabel + ' là bắt buộc', path: ['accountNumber'] });
  }
  if (['MOMO', 'VNPAY'].includes(data.type) && !/^[0-9]{10,11}$/.test(data.accountNumber || '')) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Số điện thoại phải gồm 10 đến 11 chữ số', path: ['accountNumber'] });
  }
  if (data.type === 'BANKING' && !data.bankName) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Tên ngân hàng là bắt buộc', path: ['bankName'] });
  }
});

export default function PaymentAccountList() {
  const { data: accountsData = [], isLoading } = usePaymentAccounts();
  const createAccountMutation = useCreatePaymentAccount();
  const updateAccountMutation = useUpdatePaymentAccount();
  const deleteAccountMutation = useDeletePaymentAccount();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState(null);
  const [deletingAccount, setDeletingAccount] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [fileError, setFileError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(paymentAccountSchema),
    defaultValues: {
      type: 'BANKING',
      accountName: '',
      accountNumber: '',
      bankName: '',
      isActive: true,
    },
  });

  const selectedType = useWatch({ control, name: 'type' });

  const handleOpenCreateModal = () => {
    setEditingAccount(null);
    setSelectedFile(null);
    setPreviewUrl(null);
    setFileError('');
    reset({
      type: 'BANKING',
      accountName: '',
      accountNumber: '',
      bankName: '',
      isActive: true,
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (account) => {
    setEditingAccount(account);
    setSelectedFile(null);
    setPreviewUrl(account.qrImageUrl || null);
    setFileError('');
    reset({
      type: account.type,
      accountName: account.accountName,
      accountNumber: account.accountNumber || '',
      bankName: account.bankName || '',
      isActive: account.isActive,
    });
    setIsModalOpen(true);
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    setFileError('');

    if (!file) {
      setSelectedFile(null);
      return;
    }

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setFileError('Định dạng tệp không hợp lệ. Chỉ chấp nhận .jpg, .jpeg, .png, .webp, .gif');
      setSelectedFile(null);
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setFileError('Dung lượng tệp quá lớn. Kích thước tối đa là 5MB');
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const onSubmit = async (data) => {
    if (fileError) return;
    if (isQrPaymentMethod(data.type) && !selectedFile && !previewUrl) {
      setFileError('Ảnh QR tĩnh là bắt buộc cho tài khoản QR.');
      return;
    }

    try {
      const formData = new FormData();
      if (!editingAccount?.isUsed) {
        formData.append('type', data.type);
        formData.append('accountName', data.accountName);
      }
      if (!editingAccount?.isUsed && data.accountNumber) formData.append('accountNumber', data.accountNumber);
      if (!editingAccount?.isUsed && data.bankName) formData.append('bankName', data.bankName);
      formData.append('isActive', data.isActive);

      if (selectedFile && !editingAccount?.isUsed) {
        formData.append('image', selectedFile);
      }

      if (editingAccount) {
        await updateAccountMutation.mutateAsync({ id: editingAccount.id, formData });
        toast.success('Cập nhật tài khoản nhận tiền thành công.');
      } else {
        await createAccountMutation.mutateAsync(formData);
        toast.success('Thêm mới tài khoản nhận tiền thành công.');
      }
      setIsModalOpen(false);
    } catch (error) {
      const errMsg = formatApiError(error, 'Có lỗi xảy ra khi lưu tài khoản.');
      toast.error(errMsg);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingAccount) return;
    try {
      await deleteAccountMutation.mutateAsync(deletingAccount.id);
      toast.success('Xóa tài khoản nhận tiền thành công.');
      setDeletingAccount(null);
    } catch (error) {
      const errMsg = formatApiError(error, 'Không thể xóa tài khoản này.');
      toast.error(errMsg);
      setDeletingAccount(null);
    }
  };

  const accounts = Array.isArray(accountsData) ? accountsData : (accountsData.data || []);

  return (
    <div className="p-6 font-sans space-y-6 bg-cream min-h-screen">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-cream-card p-5 rounded-xl border border-cream-border shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-coffee/10 rounded-lg text-coffee">
            <CreditCard className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-coffee">Tài khoản Nhận tiền & Mã QR</h1>
            <p className="text-sm text-coffee-light">{'Quỹ tiền mặt, tài khoản ngân hàng và mã QR tĩnh'}</p>
          </div>
        </div>
        <Button onClick={handleOpenCreateModal} className="bg-coffee hover:bg-coffee/90 text-cream gap-2">
          <Plus className="w-4 h-4" />
          Thêm tài khoản
        </Button>
      </div>

      {/* Account Table */}
      <div className="bg-cream-card rounded-xl border border-cream-border shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-coffee-light">Đang tải danh sách tài khoản...</div>
        ) : accounts.length === 0 ? (
          <div className="p-8 text-center text-coffee-light">Chưa có tài khoản nhận tiền nào. Hãy thêm mới!</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-cream-border bg-cream/50 text-coffee font-semibold text-sm">
                  <th className="p-4">Phương thức</th>
                  <th className="p-4">Tên chủ TK / Mô tả</th>
                  <th className="p-4">Số TK / SĐT</th>
                  <th className="p-4">Ngân hàng</th>
                  <th className="p-4 text-center">Mã QR Tĩnh</th>
                  <th className="p-4 text-center">Trạng thái</th>
                  <th className="p-4 text-right">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-border text-sm text-coffee">
                {accounts.map((acc) => (
                  <tr key={acc.id} className="hover:bg-cream/30 transition-colors">
                    <td className="p-4 font-semibold">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${
                          acc.type === 'BANKING'
                            ? 'bg-blue-100 text-blue-800'
                            : acc.type === 'CASH'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {SUPPORTED_PAYMENT_METHODS.includes(acc.type)
                          ? acc.type
                          : 'Phương thức không xác định'}
                      </span>
                    </td>
                    <td className="p-4 font-medium text-coffee">{acc.accountName}</td>
                    <td className="p-4 font-mono text-coffee-light">{acc.accountNumber || '—'}</td>
                    <td className="p-4 text-coffee-light">{acc.bankName || '—'}</td>
                    <td className="p-4 text-center">
                      {acc.qrImageUrl ? (
                        <img
                          src={acc.qrImageUrl}
                          alt="QR Code"
                          className="w-10 h-10 object-cover rounded border border-cream-border mx-auto cursor-pointer hover:scale-105 transition-transform"
                          onClick={() => window.open(acc.qrImageUrl, '_blank')}
                        />
                      ) : (
                        <span className="text-xs text-coffee-light/60 flex items-center justify-center gap-1">
                          <QrCode className="w-3.5 h-3.5" /> Chưa có ảnh
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-center">
                      {acc.isActive ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sage/20 text-sage-dark">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Kích hoạt
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-500">
                          <XCircle className="w-3.5 h-3.5" /> Tắt
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-right space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenEditModal(acc)}
                        disabled={!SUPPORTED_PAYMENT_METHODS.includes(acc.type)}
                        title={!SUPPORTED_PAYMENT_METHODS.includes(acc.type) ? 'Phương thức đã ngừng hỗ trợ' : undefined}
                        className="border-cream-border text-coffee hover:bg-cream"
                      >
                        <Pencil className="w-3.5 h-3.5 mr-1" /> Sửa
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setDeletingAccount(acc)}
                        disabled={acc.isUsed}
                        title={acc.isUsed ? 'Tài khoản đã được sử dụng, chỉ có thể tắt kích hoạt' : undefined}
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
              {editingAccount ? 'Sửa tài khoản nhận tiền' : 'Thêm tài khoản nhận tiền mới'}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="type" className="text-coffee font-medium">Loại phương thức <span className="text-rust">*</span></Label>
              <select
                id="type"
                disabled={editingAccount?.isUsed}
                {...register('type')}
                className="w-full bg-cream border border-cream-border text-coffee text-sm rounded-md p-2.5 focus:outline-none focus:ring-1 focus:ring-coffee"
              >
                <option value="BANKING">Ngân hàng (BANKING)</option>
                <option value="MOMO">Ví MoMo (MOMO)</option>
                <option value="VNPAY">Ví VNPay (VNPAY)</option>
                <option value="CASH">Tiền mặt (CASH)</option>
              </select>
              {errors.type && <p className="text-xs text-rust font-medium">{errors.type.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="accountName" className="text-coffee font-medium">
                {selectedType === 'CASH' ? 'Tên mô tả quỹ' : 'Tên chủ tài khoản'} <span className="text-rust">*</span>
              </Label>
              <Input
                id="accountName"
                disabled={editingAccount?.isUsed}
                placeholder={selectedType === 'CASH' ? 'VD: Quỹ tiền mặt tại quầy' : 'VD: NGUYEN VAN A'}
                {...register('accountName')}
                className="bg-cream border-cream-border focus-visible:ring-coffee"
              />
              {errors.accountName && <p className="text-xs text-rust font-medium">{errors.accountName.message}</p>}
            </div>

            {selectedType !== 'CASH' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="accountNumber" className="text-coffee font-medium">
                    {getPaymentMethodMeta(selectedType).accountNumberLabel} <span className="text-rust">*</span>
                  </Label>
                  <Input
                    id="accountNumber"
                    disabled={editingAccount?.isUsed}
                    placeholder="VD: 190012345678"
                    {...register('accountNumber')}
                    className="bg-cream border-cream-border focus-visible:ring-coffee font-mono"
                  />
                  {errors.accountNumber && <p className="text-xs text-rust font-medium">{errors.accountNumber.message}</p>}
                </div>

                {selectedType === 'BANKING' && (
                  <div className="space-y-1.5">
                    <Label htmlFor="bankName" className="text-coffee font-medium">Tên ngân hàng <span className="text-rust">*</span></Label>
                    <Input
                      id="bankName"
                      disabled={editingAccount?.isUsed}
                      placeholder="VD: Vietcombank, MB, Techcombank..."
                      {...register('bankName')}
                      className="bg-cream border-cream-border focus-visible:ring-coffee"
                    />
                    {errors.bankName && <p className="text-xs text-rust font-medium">{errors.bankName.message}</p>}
                  </div>
                )}
              </div>
            )}

            {selectedType !== 'CASH' && (
              <div className="space-y-1.5 border border-cream-border rounded-lg p-3 bg-cream/30">
                <Label className="text-coffee font-medium block">Ảnh Mã QR Tĩnh (Tải lên từ máy tính)</Label>
                <div className="flex items-center gap-4 mt-2">
                  {previewUrl ? (
                    <img src={previewUrl} alt="QR Preview" className="w-20 h-20 object-cover rounded border border-cream-border" />
                  ) : (
                    <div className="w-20 h-20 bg-cream-border text-coffee-light flex items-center justify-center rounded text-xs">
                      Chưa chọn
                    </div>
                  )}
                  <div className="flex-1 space-y-1">
                    <Label htmlFor="qr-input" className="cursor-pointer inline-flex items-center px-3 py-1.5 bg-coffee/10 hover:bg-coffee/20 text-coffee text-xs font-semibold rounded-md gap-1.5">
                      <Upload className="w-3.5 h-3.5" /> chọn tệp ảnh QR
                    </Label>
                    <input
                      id="qr-input"
                      type="file"
                      disabled={editingAccount?.isUsed}
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    <p className="text-[11px] text-coffee-light">Chấp nhận JPG, PNG, WEBP (≤ 5MB)</p>
                    {fileError && <p className="text-xs text-rust font-medium">{fileError}</p>}
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center gap-2 pt-2">
              <input
                id="isActive"
                type="checkbox"
                {...register('isActive')}
                className="w-4 h-4 text-coffee rounded border-cream-border focus:ring-coffee"
              />
              <Label htmlFor="isActive" className="text-coffee font-medium cursor-pointer">
                Kích hoạt tài khoản này ngay
              </Label>
            </div>

            <DialogFooter className="pt-4 gap-2">
              <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} className="border-cream-border text-coffee">
                Hủy
              </Button>
              <Button
                type="submit"
                disabled={createAccountMutation.isPending || updateAccountMutation.isPending}
                className="bg-coffee hover:bg-coffee/90 text-cream"
              >
                {editingAccount ? 'Lưu thay đổi' : 'Tạo tài khoản'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={!!deletingAccount}
        onClose={() => setDeletingAccount(null)}
        onConfirm={handleDeleteConfirm}
        title="Xác nhận xóa tài khoản"
        description={`Bạn có chắc chắn muốn xóa tài khoản "${deletingAccount?.accountName}" không? Action này sẽ xóa cả ảnh QR tương ứng trên Supabase Storage.`}
        confirmText="Xóa tài khoản"
        cancelText="Hủy"
        variant="danger"
      />
    </div>
  );
}
