import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useTables, useUpdateTableStatus } from '../../hooks/useTables.js';
import { useCartStore } from '../../stores/cartStore.js';
import { useSocketStore } from '../../stores/socketStore.js';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card.jsx';
import { Coffee, UserCheck, CalendarCheck, ShoppingBag } from 'lucide-react';
import { toast } from 'sonner';
import { formatApiError } from '../../lib/utils.js';
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx';
import { Button } from '../../components/ui/button.jsx';

export default function TableGrid() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: tablesData, isLoading, error } = useTables();
  const updateStatusMutation = useUpdateTableStatus();
  const setTable = useCartStore((state) => state.setTable);
  const socket = useSocketStore((state) => state.socket);

  const [selectedTableForRelease, setSelectedTableForRelease] = useState(null);
  const [isReleasing, setIsReleasing] = useState(false);

  useEffect(() => {
    if (!socket) return;

    socket.on('table:statusUpdated', () => {
      queryClient.invalidateQueries({ queryKey: ['tables'] });
    });

    return () => {
      socket.off('table:statusUpdated');
    };
  }, [socket, queryClient]);

  const handleTableClick = (table) => {
    // Set active table in cart store
    setTable(table.id);
    // Navigate to order screen
    navigate(`/pos/order/${table.id}`);
  };

  const handleCounterOrder = () => {
    setTable('counter');
    navigate('/pos/order/counter');
  };

  const handleReleaseTableClick = (e, table) => {
    e.stopPropagation();
    setSelectedTableForRelease(table);
  };

  const handleStatusChange = async (e, table, newStatus, successMsg) => {
    e.stopPropagation();
    try {
      await updateStatusMutation.mutateAsync({ id: table.id, status: newStatus });
      toast.success(successMsg || `Cập nhật trạng thái bàn ${table.tableName} thành công`);
      queryClient.invalidateQueries({ queryKey: ['tables'] });
    } catch (err) {
      toast.error(formatApiError(err, 'Có lỗi khi chuyển trạng thái bàn'));
    }
  };

  const handleConfirmRelease = async () => {
    if (!selectedTableForRelease) return;
    setIsReleasing(true);
    try {
      await updateStatusMutation.mutateAsync({ id: selectedTableForRelease.id, status: 'AVAILABLE' });
      toast.success(`Đã trả bàn ${selectedTableForRelease.tableName} thành công`);
      queryClient.invalidateQueries({ queryKey: ['tables'] });
      setSelectedTableForRelease(null);
    } catch (err) {
      toast.error(formatApiError(err, 'Lỗi khi thực hiện trả bàn'));
    } finally {
      setIsReleasing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center font-sans">
        <span className="text-coffee font-medium animate-pulse">Đang tải sơ đồ bàn ăn...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-[50vh] items-center justify-center text-center p-4 font-sans">
        <p className="text-rust font-medium">Lỗi tải dữ liệu bàn ăn. Vui lòng thử lại.</p>
      </div>
    );
  }

  const tables = Array.isArray(tablesData) ? tablesData : (tablesData?.data || []);

  return (
    <div className="space-y-6 font-sans">
      <div className="border-b border-cream-border pb-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
        <div>
          <h2 className="text-2xl font-bold text-coffee">Sơ đồ bàn ăn</h2>
          <p className="text-sm text-coffee-light mt-1">Chọn bàn ăn để thực hiện gọi món và thanh toán</p>
        </div>
        <Button
          type="button"
          onClick={handleCounterOrder}
          className="bg-coffee hover:bg-coffee-light text-cream font-bold gap-2"
        >
          <ShoppingBag className="h-4 w-4" />
          {'T\u1ea1o \u0111\u01a1n mang \u0111i t\u1ea1i qu\u1ea7y'}
        </Button>
      </div>

      {/* Grid of table cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {tables.map((table) => {
          const isOccupied = table.status === 'OCCUPIED';
          const isReserved = table.status === 'RESERVED';

          let cardStyle = 'bg-sage text-sage-dark border-sage-dark/10 hover:shadow-md';
          let StatusIcon = Coffee;
          let statusLabel = 'Trống';

          if (isOccupied) {
            cardStyle = 'bg-amber text-amber-dark border-amber-dark/10 hover:shadow-md';
            StatusIcon = UserCheck;
            statusLabel = 'Có khách';
          } else if (isReserved) {
            cardStyle = 'bg-blue-100 text-blue-900 border-blue-200 hover:shadow-md';
            StatusIcon = CalendarCheck;
            statusLabel = 'Đặt trước';
          }

          return (
            <Card
              key={table.id}
              onClick={() => handleTableClick(table)}
              className={`cursor-pointer transition-all duration-200 hover:scale-105 border shadow-sm rounded-xl font-sans ${cardStyle}`}
            >
              <CardHeader className="p-3 pb-1 flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-base font-bold truncate" title={table.tableName}>
                  {table.tableName}
                </CardTitle>
                <StatusIcon className="h-4 w-4 opacity-80 shrink-0" />
              </CardHeader>

              <CardContent className="p-3 pt-1 space-y-2">
                <div className="flex items-center justify-between text-[11px] opacity-90 font-medium">
                  <span className="truncate">{table.zone || 'Khu vực chính'}</span>
                  <span className="shrink-0">{table.capacity || 4} chỗ</span>
                </div>

                <div className="flex items-center justify-between gap-1 pt-1 border-t border-black/5">
                  <span className="text-[11px] font-bold uppercase tracking-wider">
                    {statusLabel}
                  </span>

                  {isOccupied && (
                    <button
                      onClick={(e) => handleReleaseTableClick(e, table)}
                      className="text-[10px] bg-rust hover:bg-rust-dark text-cream font-bold px-2 py-0.5 rounded transition-colors shadow-sm"
                    >
                      Trả bàn
                    </button>
                  )}

                  {isReserved && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleTableClick(table)}
                        disabled={updateStatusMutation.isPending}
                        className="text-[10px] bg-sage-dark text-white hover:bg-sage-dark/90 font-bold px-1.5 py-0.5 rounded transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                        title="Khách đến nhận bàn"
                      >
                        Nhận bàn
                      </button>
                      <button
                        onClick={(e) => handleStatusChange(e, table, 'AVAILABLE', `Đã hủy đặt bàn ${table.tableName}`)}
                        disabled={updateStatusMutation.isPending}
                        className="text-[10px] bg-gray-200 text-gray-700 hover:bg-gray-300 font-bold px-1.5 py-0.5 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        title="Hủy đặt bàn"
                      >
                        Hủy
                      </button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Dialog confirm release table */}
      <ConfirmDialog
        isOpen={!!selectedTableForRelease}
        onClose={() => setSelectedTableForRelease(null)}
        onConfirm={handleConfirmRelease}
        loading={isReleasing}
        title="Xác nhận trả bàn"
        description={selectedTableForRelease ? `Bạn có chắc chắn muốn trả bàn "${selectedTableForRelease.tableName}" và chuyển trạng thái về TRỐNG không?` : ''}
        confirmText="Trả bàn"
        cancelText="Hủy"
      />
    </div>
  );
}
