import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from 'sonner';
import { formatApiError } from '../../lib/utils.js';
import { Plus, Pencil, Trash2, Grid, Filter, Search } from 'lucide-react';
import { useTables, useCreateTable, useUpdateTable, useDeleteTable } from '../../hooks/useTables.js';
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

const tableSchema = z.object({
  tableName: z.string().trim().min(1, 'Tên bàn không được để trống').max(50, 'Tối đa 50 ký tự'),
  zone: z.string().trim().max(50, 'Tối đa 50 ký tự').optional(),
  capacity: z.coerce.number().int('Số chỗ ngồi phải là số nguyên').min(1, 'Số chỗ tối thiểu là 1').default(4),
  status: z.enum(['AVAILABLE', 'OCCUPIED', 'RESERVED']).default('AVAILABLE'),
});

export default function TableList() {
  const { data: tables = [], isLoading, error } = useTables();
  const createMutation = useCreateTable();
  const updateMutation = useUpdateTable();
  const deleteMutation = useDeleteTable();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTable, setEditingTable] = useState(null);
  const [deletingTable, setDeletingTable] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedZone, setSelectedZone] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(tableSchema),
    defaultValues: {
      tableName: '',
      zone: 'Khu vực chính',
      capacity: 4,
      status: 'AVAILABLE',
    },
  });

  const handleOpenAddModal = () => {
    setEditingTable(null);
    reset({
      tableName: '',
      zone: 'Khu vực chính',
      capacity: 4,
      status: 'AVAILABLE',
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (table) => {
    setEditingTable(table);
    reset({
      tableName: table.tableName,
      zone: table.zone || 'Khu vực chính',
      capacity: table.capacity || 4,
      status: table.status,
    });
    setIsModalOpen(true);
  };

  const onSubmit = async (data) => {
    try {
      const payload = {
        tableName: data.tableName,
        zone: data.zone && data.zone.trim() ? data.zone.trim() : 'Khu vực chính',
        capacity: Number(data.capacity),
        status: data.status,
      };

      if (editingTable) {
        await updateMutation.mutateAsync({ id: editingTable.id, data: payload });
        toast.success(`Cập nhật thông tin bàn "${data.tableName}" thành công.`);
      } else {
        await createMutation.mutateAsync(payload);
        toast.success(`Thêm mới bàn ăn "${data.tableName}" thành công.`);
      }
      setIsModalOpen(false);
    } catch (err) {
      const errMsg = formatApiError(err, 'Có lỗi xảy ra khi lưu thông tin bàn.');
      toast.error(errMsg);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingTable) return;
    try {
      await deleteMutation.mutateAsync(deletingTable.id);
      toast.success(`Xóa bàn ăn "${deletingTable.tableName}" thành công.`);
      setDeletingTable(null);
    } catch (err) {
      const errMsg = formatApiError(err, 'Không thể xóa bàn ăn này.');
      toast.error(errMsg);
      setDeletingTable(null);
    }
  };

  // Filter tables
  const tableList = Array.isArray(tables) ? tables : (tables.data || []);
  
  const zones = Array.from(
    new Set(tableList.map((t) => (t.zone && t.zone.trim() ? t.zone.trim() : 'Khu vực chính')))
  );

  const filteredTables = tableList.filter((table) => {
    const tableZone = table.zone && table.zone.trim() ? table.zone.trim() : 'Khu vực chính';
    const matchesSearch = table.tableName.toLowerCase().includes(searchQuery.toLowerCase().trim());
    const matchesZone = selectedZone === 'ALL' || tableZone === selectedZone;
    const matchesStatus = selectedStatus === 'ALL' || table.status === selectedStatus;
    return matchesSearch && matchesZone && matchesStatus;
  });

  if (isLoading) {
    return (
      <div className="flex h-[60vh] items-center justify-center font-sans">
        <span className="text-coffee font-medium animate-pulse">Đang tải danh sách bàn ăn...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-[60vh] items-center justify-center font-sans text-rust">
        Lỗi tải dữ liệu bàn ăn. Vui lòng thử lại sau.
      </div>
    );
  }

  return (
    <div className="p-6 font-sans space-y-6 bg-cream min-h-screen">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-cream-card p-5 rounded-xl border border-cream-border shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-coffee/10 rounded-lg text-coffee">
            <Grid className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-coffee">Quản lý Bàn ăn</h1>
            <p className="text-sm text-coffee-light">Cấu hình danh sách bàn, khu vực/tầng, số chỗ ngồi và trạng thái</p>
          </div>
        </div>
        <Button onClick={handleOpenAddModal} className="bg-coffee hover:bg-coffee/90 text-cream gap-2">
          <Plus className="w-4 h-4" />
          Thêm bàn mới
        </Button>
      </div>

      {/* Filter Bar */}
      <div className="bg-cream-card p-4 rounded-xl border border-cream-border shadow-sm flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-coffee-light" />
          <Input
            placeholder="Tìm theo tên bàn..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 bg-cream border-cream-border focus-visible:ring-coffee text-sm"
          />
        </div>

        {/* Dropdowns */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-coffee-light" />
            <select
              value={selectedZone}
              onChange={(e) => setSelectedZone(e.target.value)}
              className="bg-cream border border-cream-border text-coffee text-sm rounded-md p-2 focus:outline-none focus:ring-1 focus:ring-coffee"
            >
              <option value="ALL">Tất cả Khu vực</option>
              {zones.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </select>
          </div>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="bg-cream border border-cream-border text-coffee text-sm rounded-md p-2 focus:outline-none focus:ring-1 focus:ring-coffee"
          >
            <option value="ALL">Tất cả Trạng thái</option>
            <option value="AVAILABLE">Trống (AVAILABLE)</option>
            <option value="OCCUPIED">Có khách (OCCUPIED)</option>
            <option value="RESERVED">Đặt trước (RESERVED)</option>
          </select>
        </div>
      </div>

      {/* Table Data */}
      <div className="bg-cream-card rounded-xl border border-cream-border shadow-sm overflow-hidden">
        {filteredTables.length === 0 ? (
          <div className="p-8 text-center text-coffee-light">Không tìm thấy bàn ăn nào phù hợp.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-cream-border bg-cream/50 text-coffee font-semibold text-sm">
                  <th className="p-4">STT</th>
                  <th className="p-4">Tên bàn</th>
                  <th className="p-4">Khu vực / Tầng</th>
                  <th className="p-4 text-center">Số chỗ ngồi</th>
                  <th className="p-4 text-center">Trạng thái</th>
                  <th className="p-4 text-right">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-border text-sm text-coffee">
                {filteredTables.map((t, index) => (
                  <tr key={t.id} className="hover:bg-cream/30 transition-colors">
                    <td className="p-4 text-coffee-light font-mono">{index + 1}</td>
                    <td className="p-4 font-bold text-coffee">{t.tableName}</td>
                    <td className="p-4 font-medium text-coffee-light">
                      {t.zone && t.zone.trim() ? t.zone.trim() : 'Khu vực chính'}
                    </td>
                    <td className="p-4 text-center font-semibold">{t.capacity || 4} chỗ</td>
                    <td className="p-4 text-center">
                      <StatusBadge status={t.status} />
                    </td>
                    <td className="p-4 text-right space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenEditModal(t)}
                        className="border-cream-border text-coffee hover:bg-cream"
                      >
                        <Pencil className="w-3.5 h-3.5 mr-1" /> Sửa
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setDeletingTable(t)}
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
        <DialogContent className="bg-cream-card border-cream-border sm:max-w-md font-sans">
          <DialogHeader>
            <DialogTitle className="text-coffee text-xl font-bold">
              {editingTable ? 'Sửa thông tin bàn ăn' : 'Thêm bàn ăn mới'}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="tableName" className="text-coffee font-medium">
                Tên bàn <span className="text-rust">*</span>
              </Label>
              <Input
                id="tableName"
                placeholder="VD: Bàn 01, Bàn Tầng 2-05..."
                {...register('tableName')}
                className="bg-cream border-cream-border focus-visible:ring-coffee font-bold text-coffee"
              />
              {errors.tableName && <p className="text-xs text-rust font-medium">{errors.tableName.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="zone" className="text-coffee font-medium">Khu vực / Tầng</Label>
              <Input
                id="zone"
                placeholder="VD: Tầng 1, Sân vườn, Tầng 2..."
                {...register('zone')}
                className="bg-cream border-cream-border focus-visible:ring-coffee"
              />
              {errors.zone && <p className="text-xs text-rust font-medium">{errors.zone.message}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="capacity" className="text-coffee font-medium">Số chỗ ngồi</Label>
                <Input
                  id="capacity"
                  type="number"
                  min={1}
                  placeholder="4"
                  {...register('capacity')}
                  className="bg-cream border-cream-border focus-visible:ring-coffee"
                />
                {errors.capacity && <p className="text-xs text-rust font-medium">{errors.capacity.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="status" className="text-coffee font-medium">Trạng thái</Label>
                <select
                  id="status"
                  {...register('status')}
                  className="w-full bg-cream border border-cream-border text-coffee text-sm rounded-md p-2.5 focus:outline-none focus:ring-1 focus:ring-coffee font-medium"
                >
                  <option value="AVAILABLE">Trống (AVAILABLE)</option>
                  <option value="RESERVED">Đặt trước (RESERVED)</option>
                  <option value="OCCUPIED">Có khách (OCCUPIED)</option>
                </select>
                {errors.status && <p className="text-xs text-rust font-medium">{errors.status.message}</p>}
              </div>
            </div>

            <DialogFooter className="pt-4 gap-2">
              <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} className="border-cream-border text-coffee">
                Hủy
              </Button>
              <Button
                type="submit"
                disabled={createMutation.isPending || updateMutation.isPending}
                className="bg-coffee hover:bg-coffee/90 text-cream"
              >
                {editingTable ? 'Lưu thay đổi' : 'Tạo bàn'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={!!deletingTable}
        onClose={() => setDeletingTable(null)}
        onConfirm={handleDeleteConfirm}
        title="Xác nhận xóa bàn ăn"
        description={`Bạn có chắc chắn muốn xóa bàn "${deletingTable?.tableName}" không? Hệ thống sẽ chặn xóa nếu bàn đang có khách hoặc còn đơn hàng chưa hoàn thành.`}
        confirmText="Xóa bàn"
        cancelText="Hủy"
        variant="danger"
      />
    </div>
  );
}
