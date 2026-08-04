import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MapPin, Plus, Trash2, Edit3, Star } from 'lucide-react';
import { toast } from 'sonner';
import { formatApiError } from '../../lib/utils.js';
import { addressApi } from '../../api/addressApi.js';
import { Button } from '../../components/ui/button.jsx';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../../components/ui/dialog.jsx';
import CustomerQueryError from '../../components/customer/CustomerQueryError.jsx';

export default function MyAddressesPage() {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState(null);

  const [form, setForm] = useState({
    receiverName: '',
    receiverPhone: '',
    province: 'TP. Hồ Chí Minh',
    district: 'Quận 1',
    ward: 'Phường Bến Nghé',
    addressDetail: '',
    isDefault: false,
  });

  // Fetch Addresses
  const {
    data: addressResponse,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['user-addresses'],
    queryFn: () => addressApi.getAddresses(),
  });

  const addresses = addressResponse?.data || [];

  // Mutations
  const createAddressMutation = useMutation({
    mutationFn: (data) => addressApi.createAddress(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-addresses'] });
      setIsModalOpen(false);
      toast.success('Thêm địa chỉ giao hàng thành công!');
    },
    onError: (err) => toast.error(formatApiError(err, 'Lỗi khi tạo địa chỉ.')),
  });

  const updateAddressMutation = useMutation({
    mutationFn: ({ id, data }) => addressApi.updateAddress(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-addresses'] });
      setIsModalOpen(false);
      toast.success('Cập nhật địa chỉ thành công!');
    },
    onError: (err) => toast.error(formatApiError(err, 'Lỗi khi cập nhật địa chỉ.')),
  });

  const setDefaultMutation = useMutation({
    mutationFn: (id) => addressApi.setDefaultAddress(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-addresses'] });
      toast.success('Đã đặt làm địa chỉ mặc định!');
    },
    onError: (err) => toast.error(formatApiError(err, 'Lỗi khi đổi địa chỉ mặc định.')),
  });

  const deleteAddressMutation = useMutation({
    mutationFn: (id) => addressApi.deleteAddress(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-addresses'] });
      toast.success('Xóa địa chỉ thành công!');
    },
    onError: (err) => toast.error(formatApiError(err, 'Không thể xóa địa chỉ.')),
  });

  const handleOpenAddModal = () => {
    setEditingAddress(null);
    setForm({
      receiverName: '',
      receiverPhone: '',
      province: 'TP. Hồ Chí Minh',
      district: 'Quận 1',
      ward: 'Phường Bến Nghé',
      addressDetail: '',
      isDefault: addresses.length === 0,
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (addr) => {
    setEditingAddress(addr);
    setForm({
      receiverName: addr.receiverName,
      receiverPhone: addr.receiverPhone,
      province: addr.province,
      district: addr.district,
      ward: addr.ward,
      addressDetail: addr.addressDetail,
      isDefault: addr.isDefault,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.receiverName || !form.receiverPhone || !form.addressDetail) {
      toast.error('Vui lòng điền đầy đủ các trường thông tin.');
      return;
    }

    if (editingAddress) {
      updateAddressMutation.mutate({ id: editingAddress.id, data: form });
    } else {
      createAddressMutation.mutate(form);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold font-serif text-coffee">Sổ Địa Chỉ Giao Hàng</h1>
          <p className="text-sm text-coffee-light">Quản lý danh sách địa chỉ nhận hàng cá nhân của bạn</p>
        </div>
        <Button onClick={handleOpenAddModal} className="bg-rust hover:bg-rust-dark text-white font-semibold">
          <Plus className="w-4 h-4 mr-1.5" />
          Thêm Địa Chỉ Mới
        </Button>
      </div>

      {/* Address List */}
      {isLoading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="h-24 bg-white rounded-2xl border border-amber-900/10 animate-pulse" />
          ))}
        </div>
      ) : isError ? (
        <CustomerQueryError
          error={error}
          onRetry={refetch}
          title="Không thể tải sổ địa chỉ"
        />
      ) : addresses.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border border-amber-900/10 space-y-4">
          <MapPin className="w-12 h-12 text-coffee-light/30 mx-auto" />
          <h3 className="text-base font-bold text-coffee">Chưa Có Địa Chỉ Nào</h3>
          <p className="text-sm text-coffee-light">Hãy thêm địa chỉ giao hàng để thuận tiện cho việc đặt đồ uống!</p>
          <Button onClick={handleOpenAddModal} className="bg-rust text-white">
            Thêm Địa Chỉ Ngay
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {addresses.map((addr) => (
            <div
              key={addr.id}
              className="bg-white rounded-2xl p-5 border border-amber-900/10 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center space-x-3">
                  <span className="font-bold text-coffee text-base">{addr.receiverName}</span>
                  <span className="text-xs text-coffee-light">({addr.receiverPhone})</span>
                  {addr.isDefault && (
                    <span className="bg-amber-100 text-amber-800 text-xs font-bold px-2.5 py-0.5 rounded-full flex items-center">
                      <Star className="w-3 h-3 mr-1 fill-amber-600 text-amber-600" />
                      Mặc định
                    </span>
                  )}
                </div>
                <p className="text-xs text-coffee-light leading-relaxed">
                  {addr.addressDetail}, {addr.ward}, {addr.district}, {addr.province}
                </p>
              </div>

              {/* Actions */}
              <div className="flex items-center space-x-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-amber-900/5">
                {!addr.isDefault && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setDefaultMutation.mutate(addr.id)}
                    className="text-xs text-coffee hover:bg-cream-dark border-amber-900/15"
                  >
                    Đặt Mặc Định
                  </Button>
                )}
                <button
                  onClick={() => handleOpenEditModal(addr)}
                  className="p-2 text-coffee-light hover:text-rust transition-colors"
                  title="Sửa địa chỉ"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    if (window.confirm('Bạn có chắc chắn muốn xóa địa chỉ này?')) {
                      deleteAddressMutation.mutate(addr.id);
                    }
                  }}
                  className="p-2 text-coffee-light hover:text-red-600 transition-colors"
                  title="Xóa địa chỉ"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-md bg-cream border-amber-900/10">
          <DialogHeader>
            <DialogTitle className="font-serif text-coffee text-lg">
              {editingAddress ? 'Chỉnh Sửa Địa Chỉ' : 'Thêm Địa Chỉ Mới'}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 py-2">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-coffee">Tên người nhận</label>
              <input
                type="text"
                value={form.receiverName}
                onChange={(e) => setForm({ ...form, receiverName: e.target.value })}
                className="w-full text-sm px-3 py-2 rounded-lg bg-white border border-amber-900/15 focus:outline-none focus:ring-2 focus:ring-rust/30 text-coffee"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-coffee">Số điện thoại nhận hàng</label>
              <input
                type="text"
                value={form.receiverPhone}
                onChange={(e) => setForm({ ...form, receiverPhone: e.target.value })}
                className="w-full text-sm px-3 py-2 rounded-lg bg-white border border-amber-900/15 focus:outline-none focus:ring-2 focus:ring-rust/30 text-coffee"
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-coffee">Tỉnh/TP</label>
                <input
                  type="text"
                  value={form.province}
                  onChange={(e) => setForm({ ...form, province: e.target.value })}
                  className="w-full text-xs px-2 py-1.5 rounded-lg bg-white border border-amber-900/15"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-coffee">Quận/Huyện</label>
                <input
                  type="text"
                  value={form.district}
                  onChange={(e) => setForm({ ...form, district: e.target.value })}
                  className="w-full text-xs px-2 py-1.5 rounded-lg bg-white border border-amber-900/15"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-coffee">Phường/Xã</label>
                <input
                  type="text"
                  value={form.ward}
                  onChange={(e) => setForm({ ...form, ward: e.target.value })}
                  className="w-full text-xs px-2 py-1.5 rounded-lg bg-white border border-amber-900/15"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-coffee">Địa chỉ chi tiết (Số nhà, tên đường)</label>
              <input
                type="text"
                placeholder="VD: 123 Nguyễn Huệ"
                value={form.addressDetail}
                onChange={(e) => setForm({ ...form, addressDetail: e.target.value })}
                className="w-full text-sm px-3 py-2 rounded-lg bg-white border border-amber-900/15 focus:outline-none focus:ring-2 focus:ring-rust/30 text-coffee"
                required
              />
            </div>

            <DialogFooter className="pt-4">
              <Button type="button" variant="ghost" size="sm" onClick={() => setIsModalOpen(false)}>
                Hủy
              </Button>
              <Button type="submit" size="sm" className="bg-rust text-white">
                {editingAddress ? 'Lưu Cập Nhật' : 'Thêm Địa Chỉ'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
