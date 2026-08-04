import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from 'sonner';
import { formatApiError } from '../../lib/utils.js';
import { Plus, Pencil, Lock, Users, Search, Shield } from 'lucide-react';
import { useUsers, useRoles, useCreateUser, useUpdateUser, useAssignRoles, useDeleteUser } from '../../hooks/useUsers.js';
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

const createUserSchema = z.object({
  name: z.string().trim().min(1, 'Tên nhân viên không được để trống'),
  email: z.string().trim().email('Email không đúng định dạng'),
  password: z.string().trim().min(6, 'Mật khẩu phải có ít nhất 6 ký tự'),
  phone: z.string().trim().optional().refine((val) => !val || /^[0-9]{10,11}$/.test(val), {
    message: 'Số điện thoại phải từ 10-11 chữ số',
  }),
  roleName: z.enum(['ADMIN', 'STAFF'], { required_error: 'Vui lòng chọn vai trò' }),
});

const updateUserSchema = z.object({
  name: z.string().trim().min(1, 'Tên nhân viên không được để trống'),
  email: z.string().trim().email('Email không đúng định dạng'),
  phone: z.string().trim().optional().refine((val) => !val || /^[0-9]{10,11}$/.test(val), {
    message: 'Số điện thoại phải từ 10-11 chữ số',
  }),
  status: z.enum(['ACTIVE', 'INACTIVE']),
  roleName: z.enum(['ADMIN', 'STAFF']),
});

export default function UserList() {
  const [searchKeyword, setSearchKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [lockingUser, setLockingUser] = useState(null);

  const queryParams = { limit: 100 };
  if (searchKeyword) queryParams.search = searchKeyword;
  if (statusFilter) queryParams.status = statusFilter;

  const { data: usersData = [], isLoading } = useUsers(queryParams);
  const { data: rolesData = [] } = useRoles();

  const createUserMutation = useCreateUser();
  const updateUserMutation = useUpdateUser();
  const assignRolesMutation = useAssignRoles();
  const deleteUserMutation = useDeleteUser();

  const users = Array.isArray(usersData) ? usersData : (usersData.data || []);
  const roles = Array.isArray(rolesData) ? rolesData : (rolesData.data || []);

  const activeSchema = editingUser ? updateUserSchema : createUserSchema;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(activeSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      phone: '',
      roleName: 'STAFF',
      status: 'ACTIVE',
    },
  });

  const handleOpenCreateModal = () => {
    setEditingUser(null);
    reset({
      name: '',
      email: '',
      password: '',
      phone: '',
      roleName: 'STAFF',
      status: 'ACTIVE',
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (user) => {
    setEditingUser(user);
    const primaryRole = user.roles?.includes('ADMIN') ? 'ADMIN' : 'STAFF';
    reset({
      name: user.name || '',
      email: user.email || '',
      password: '',
      phone: user.phone || '',
      roleName: primaryRole,
      status: user.status || 'ACTIVE',
    });
    setIsModalOpen(true);
  };

  const getRoleIdByName = (roleName) => {
    const found = roles.find((r) => r.name === roleName);
    if (found) return found.id;
    return roleName === 'ADMIN' ? 1 : 2;
  };

  const onSubmit = async (data) => {
    try {
      const roleId = getRoleIdByName(data.roleName);

      if (editingUser) {
        // Update basic info
        await updateUserMutation.mutateAsync({
          id: editingUser.id,
          data: {
            name: data.name,
            email: data.email,
            phone: data.phone || null,
            status: data.status,
          },
        });

        // Update role if changed
        const currentRole = editingUser.roles?.includes('ADMIN') ? 'ADMIN' : 'STAFF';
        if (currentRole !== data.roleName) {
          await assignRolesMutation.mutateAsync({
            id: editingUser.id,
            roleIds: [roleId],
          });
        }

        toast.success('Cập nhật thông tin nhân viên thành công.');
      } else {
        // Create user
        await createUserMutation.mutateAsync({
          name: data.name,
          email: data.email,
          password: data.password,
          phone: data.phone || null,
          roleIds: [roleId],
        });

        toast.success('Thêm nhân viên mới thành công.');
      }

      setIsModalOpen(false);
    } catch (error) {
      const errMsg = formatApiError(error, 'Có lỗi xảy ra khi lưu thông tin nhân viên.');
      toast.error(errMsg);
    }
  };

  const handleLockConfirm = async () => {
    if (!lockingUser) return;
    try {
      await deleteUserMutation.mutateAsync(lockingUser.id);
      toast.success(`Đã khóa tài khoản nhân viên "${lockingUser.name}".`);
      setLockingUser(null);
    } catch (error) {
      const errMsg = formatApiError(error, 'Không thể khóa tài khoản này.');
      toast.error(errMsg);
      setLockingUser(null);
    }
  };

  return (
    <div className="p-6 font-sans space-y-6 bg-cream min-h-screen">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-cream-card p-5 rounded-xl border border-cream-border shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-coffee/10 rounded-lg text-coffee">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-coffee">Quản lý Nhân viên</h1>
            <p className="text-sm text-coffee-light">Danh sách tài khoản nhân viên và phân quyền truy cập hệ thống</p>
          </div>
        </div>
        <Button onClick={handleOpenCreateModal} className="bg-coffee hover:bg-coffee/90 text-cream gap-2">
          <Plus className="w-4 h-4" />
          Thêm nhân viên
        </Button>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-4 bg-cream-card p-4 rounded-xl border border-cream-border shadow-sm">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-coffee-light" />
          <Input
            placeholder="Tìm theo tên, email, số điện thoại..."
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            className="pl-9 bg-cream border-cream-border focus-visible:ring-coffee"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-cream border border-cream-border text-coffee text-sm rounded-md px-3 py-2 focus:outline-none focus:ring-1 focus:ring-coffee"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="ACTIVE">Đang hoạt động (ACTIVE)</option>
          <option value="INACTIVE">Đã khóa (INACTIVE)</option>
        </select>
      </div>

      {/* User Table */}
      <div className="bg-cream-card rounded-xl border border-cream-border shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-coffee-light">Đang tải danh sách nhân viên...</div>
        ) : users.length === 0 ? (
          <div className="p-8 text-center text-coffee-light">Không tìm thấy tài khoản nhân viên nào.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-cream-border bg-cream/50 text-coffee font-semibold text-sm">
                  <th className="p-4">Họ và tên</th>
                  <th className="p-4">Email</th>
                  <th className="p-4">Số điện thoại</th>
                  <th className="p-4">Vai trò</th>
                  <th className="p-4">Trạng thái</th>
                  <th className="p-4 text-right">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-border text-sm text-coffee">
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-cream/30 transition-colors">
                    <td className="p-4 font-semibold text-coffee flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-coffee/10 text-coffee flex items-center justify-center font-bold text-xs">
                        {user.name ? user.name[0].toUpperCase() : 'U'}
                      </div>
                      {user.name}
                    </td>
                    <td className="p-4 text-coffee-light font-mono text-xs">{user.email}</td>
                    <td className="p-4 text-coffee-light text-xs">{user.phone || '—'}</td>
                    <td className="p-4">
                      <div className="flex gap-1 flex-wrap">
                        {user.roles?.map((r) => (
                          <span
                            key={r}
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              r === 'ADMIN'
                                ? 'bg-rust/10 text-rust border border-rust/20'
                                : r === 'STAFF'
                                ? 'bg-coffee/10 text-coffee border border-coffee/20'
                                : 'bg-sage/10 text-sage-dark'
                            }`}
                          >
                            <Shield className="w-3 h-3" />
                            {r}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="p-4">
                      <StatusBadge status={user.status} type="product" />
                    </td>
                    <td className="p-4 text-right space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenEditModal(user)}
                        className="border-cream-border text-coffee hover:bg-cream hover:text-coffee"
                      >
                        <Pencil className="w-3.5 h-3.5 mr-1" /> Sửa
                      </Button>
                      {user.status === 'ACTIVE' && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setLockingUser(user)}
                          className="border-rust/30 text-rust hover:bg-rust hover:text-white"
                        >
                          <Lock className="w-3.5 h-3.5 mr-1" /> Khóa
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Staff Dialog */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="bg-cream-card border-cream-border sm:max-w-md font-sans">
          <DialogHeader>
            <DialogTitle className="text-coffee text-xl font-bold">
              {editingUser ? 'Sửa thông tin nhân viên' : 'Thêm tài khoản nhân viên'}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="name" className="text-coffee font-medium">Họ và tên <span className="text-rust">*</span></Label>
              <Input
                id="name"
                placeholder="VD: Nguyễn Văn A"
                {...register('name')}
                className="bg-cream border-cream-border focus-visible:ring-coffee"
              />
              {errors.name && <p className="text-xs text-rust font-medium">{errors.name.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-coffee font-medium">Địa chỉ Email <span className="text-rust">*</span></Label>
              <Input
                id="email"
                type="email"
                placeholder="VD: staff@pos.com"
                {...register('email')}
                className="bg-cream border-cream-border focus-visible:ring-coffee"
              />
              {errors.email && <p className="text-xs text-rust font-medium">{errors.email.message}</p>}
            </div>

            {!editingUser && (
              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-coffee font-medium">Mật khẩu khởi tạo <span className="text-rust">*</span></Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Tối thiểu 6 ký tự..."
                  {...register('password')}
                  className="bg-cream border-cream-border focus-visible:ring-coffee"
                />
                {errors.password && <p className="text-xs text-rust font-medium">{errors.password.message}</p>}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="phone" className="text-coffee font-medium">Số điện thoại</Label>
              <Input
                id="phone"
                placeholder="VD: 0901234567"
                {...register('phone')}
                className="bg-cream border-cream-border focus-visible:ring-coffee"
              />
              {errors.phone && <p className="text-xs text-rust font-medium">{errors.phone.message}</p>}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="roleName" className="text-coffee font-medium">Vai trò hệ thống <span className="text-rust">*</span></Label>
                <select
                  id="roleName"
                  {...register('roleName')}
                  className="w-full bg-cream border border-cream-border text-coffee text-sm rounded-md p-2.5 focus:outline-none focus:ring-1 focus:ring-coffee"
                >
                  <option value="STAFF">Nhân viên (STAFF)</option>
                  <option value="ADMIN">Quản trị viên (ADMIN)</option>
                </select>
                {errors.roleName && <p className="text-xs text-rust font-medium">{errors.roleName.message}</p>}
              </div>

              {editingUser && (
                <div className="space-y-1.5">
                  <Label htmlFor="status" className="text-coffee font-medium">Trạng thái tài khoản</Label>
                  <select
                    id="status"
                    {...register('status')}
                    className="w-full bg-cream border border-cream-border text-coffee text-sm rounded-md p-2.5 focus:outline-none focus:ring-1 focus:ring-coffee"
                  >
                    <option value="ACTIVE">Hoạt động (ACTIVE)</option>
                    <option value="INACTIVE">Khóa tài khoản (INACTIVE)</option>
                  </select>
                  {errors.status && <p className="text-xs text-rust font-medium">{errors.status.message}</p>}
                </div>
              )}
            </div>

            <DialogFooter className="pt-4 gap-2">
              <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} className="border-cream-border text-coffee">
                Hủy
              </Button>
              <Button
                type="submit"
                disabled={createUserMutation.isPending || updateUserMutation.isPending || assignRolesMutation.isPending}
                className="bg-coffee hover:bg-coffee/90 text-cream"
              >
                {editingUser ? 'Lưu thông tin' : 'Tạo tài khoản'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Lock Account Confirmation Dialog */}
      <ConfirmDialog
        isOpen={!!lockingUser}
        onClose={() => setLockingUser(null)}
        onConfirm={handleLockConfirm}
        title="Xác nhận khóa tài khoản"
        description={`Bạn có chắc chắn muốn khóa tài khoản nhân viên "${lockingUser?.name}" (${lockingUser?.email}) không? Tài khoản sẽ chuyển sang trạng thái INACTIVE và không thể đăng nhập vào hệ thống.`}
        confirmText="Khóa tài khoản"
        cancelText="Hủy"
        variant="danger"
      />
    </div>
  );
}
