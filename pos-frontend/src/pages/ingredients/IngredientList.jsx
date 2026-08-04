import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useIngredients, useDeleteIngredient } from '../../hooks/useIngredients.js';
import { Card, CardContent } from '../../components/ui/card.jsx';
import { Button } from '../../components/ui/button.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table.jsx';
import { Badge } from '../../components/ui/badge.jsx';
import { AlertTriangle, Plus, PenTool, Edit, Trash2 } from 'lucide-react';
import { IngredientFormModal } from './IngredientFormModal.jsx';
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx';
import { toast } from 'sonner';
import { formatApiError } from '../../lib/utils.js';



export default function IngredientList() {
  const navigate = useNavigate();
  const { data: ingredients, isLoading, error } = useIngredients();
  const deleteMutation = useDeleteIngredient();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedIngredient, setSelectedIngredient] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);

  const handleOpenAdd = () => {
    setSelectedIngredient(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (ing) => {
    setSelectedIngredient(ing);
    setIsModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      toast.success(`Xóa nguyên liệu "${deleteTarget.name}" thành công.`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(formatApiError(err, 'Không thể xóa nguyên liệu.'));
    }
  };

  const formatCurrency = (value) => {
    if (value === null || value === undefined) return 'N/A';
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);
  };

  const formatNumber = (value) => {
    return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 3 }).format(value || 0);
  };

  if (isLoading) {
    return (
      <div className="flex h-[60vh] items-center justify-center font-sans">
        <span className="text-coffee font-medium animate-pulse">Đang tải danh sách nguyên liệu...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-[60vh] items-center justify-center font-sans text-rust">
        Lỗi tải dữ liệu nguyên liệu. Vui lòng thử lại sau.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Title Block */}
      <div className="border-b border-cream-border pb-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-coffee font-sans">Quản lý Nguyên liệu</h2>
          <p className="text-sm text-coffee-light font-sans mt-1">
            Quản lý danh mục nguyên liệu, tồn kho tối thiểu và cảnh báo nhập hàng
          </p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <Button
            onClick={handleOpenAdd}
            className="bg-amber hover:bg-amber-dark text-coffee font-bold text-xs px-4"
          >
            <Plus className="h-4 w-4 mr-1.5" /> Thêm nguyên liệu
          </Button>
          <Button
            onClick={() => navigate('/stock/import')}
            className="bg-coffee hover:bg-coffee-light text-cream font-bold text-xs px-4"
          >
            <Plus className="h-4 w-4 mr-1.5" /> Nhập kho
          </Button>
          <Button
            onClick={() => navigate('/stock/adjustment')}
            className="border border-cream-border text-coffee hover:bg-cream-border/20 font-bold text-xs px-4"
          >
            <PenTool className="h-4 w-4 mr-1.5" /> Điều chỉnh
          </Button>
        </div>
      </div>

      {/* Main Table */}
      <Card className="bg-cream-card border-cream-border font-sans rounded-xl shadow-sm overflow-hidden">
        <CardContent className="p-0">
          {!ingredients || ingredients.length === 0 ? (
            <div className="flex h-44 items-center justify-center text-coffee-light">
              Chưa có nguyên liệu nào trong hệ thống.
            </div>
          ) : (
            <Table>
              <TableHeader className="bg-cream-border/20">
                <TableRow className="border-cream-border hover:bg-transparent">
                  <TableHead className="text-coffee font-bold">Mã NL</TableHead>
                  <TableHead className="text-coffee font-bold">Tên nguyên liệu</TableHead>
                  <TableHead className="text-coffee font-bold">Đơn vị cơ sở</TableHead>
                  <TableHead className="text-coffee font-bold text-right">Tồn hiện tại</TableHead>
                  <TableHead className="text-coffee font-bold text-right">Tồn tối thiểu</TableHead>
                  <TableHead className="text-coffee font-bold text-right">Giá vốn đơn vị</TableHead>
                  <TableHead className="text-coffee font-bold text-center">Trạng thái</TableHead>
                  <TableHead className="text-coffee font-bold text-center">Hành động</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ingredients.map((ing) => {
                  const isLowStock = Number(ing.currentStock) < Number(ing.minStock);
                  return (
                    <TableRow 
                      key={ing.id} 
                      className={`border-cream-border ${
                        isLowStock 
                          ? 'bg-amber/10 hover:bg-amber/20' 
                          : 'hover:bg-cream/10'
                      }`}
                    >
                      <TableCell className="font-semibold text-coffee">#{ing.id}</TableCell>
                      <TableCell className="font-bold text-coffee">{ing.name}</TableCell>
                      <TableCell className="text-coffee-light font-medium">{ing.unit}</TableCell>
                      <TableCell className="text-right text-coffee font-medium">
                        {formatNumber(ing.currentStock)}
                      </TableCell>
                      <TableCell className="text-right text-coffee-light font-medium">
                        {formatNumber(ing.minStock)}
                      </TableCell>
                      <TableCell className="text-right text-terracotta font-bold">
                        {formatCurrency(ing.costPerUnit)}
                      </TableCell>
                      <TableCell className="text-center">
                        {isLowStock ? (
                          <Badge className="bg-rust hover:bg-rust text-cream font-bold text-[10px] gap-1 px-2 py-0.5">
                            <AlertTriangle className="h-3 w-3" /> Cần nhập hàng
                          </Badge>
                        ) : (
                          <Badge className="bg-sage hover:bg-sage text-cream font-bold text-[10px] px-2 py-0.5">
                            Bình thường
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex justify-center items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleOpenEdit(ing)}
                            className="h-7 w-7 p-0 text-coffee hover:bg-cream-border/20"
                            title="Sửa nguyên liệu"
                          >
                            <Edit className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setDeleteTarget(ing)}
                            className="h-7 w-7 p-0 text-rust hover:bg-rust/10"
                            title="Xóa nguyên liệu"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => navigate(`/stock/import?ingredientId=${ing.id}`)}
                            className="h-7 text-xs border-cream-border text-coffee hover:bg-cream-border/20 px-2.5 font-bold"
                          >
                            Nhập
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Form Modal */}
      <IngredientFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        ingredient={selectedIngredient}
      />

      {/* Confirm Delete Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Xác nhận xóa nguyên liệu"
        description={`Bạn có chắc chắn muốn xóa nguyên liệu "${deleteTarget?.name}"? Thao tác này sẽ không thể khôi phục.`}
        confirmText="Xóa nguyên liệu"
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}

