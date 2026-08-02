import React, { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import CustomerHeader from './CustomerHeader.jsx';
import CustomerFooter from './CustomerFooter.jsx';
import { useAuthStore } from '../../stores/authStore.js';
import { useSocketStore } from '../../stores/socketStore.js';

const STATUS_MAPPING = {
  PENDING: 'Chờ xác nhận',
  PROCESSING: 'Đang chế biến / Chuẩn bị',
  COMPLETED: 'Hoàn thành',
  CANCELLED: 'Đã hủy',
};

export default function CustomerLayout() {
  const queryClient = useQueryClient();
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const { socket, connectSocket, disconnectSocket } = useSocketStore();

  // Socket connection lifecycle
  useEffect(() => {
    if (token) {
      connectSocket(token);
    }
    return () => {
      disconnectSocket();
    };
  }, [token, connectSocket, disconnectSocket]);

  // Realtime Socket listener for Customer Order Status Updates
  useEffect(() => {
    if (!socket) return;

    const handleOrderStatusUpdated = (updatedOrder) => {
      // Only process if updated order belongs to currently logged-in customer
      if (user && updatedOrder.customerId === user.id) {
        const statusText = STATUS_MAPPING[updatedOrder.status] || updatedOrder.status;

        // Visual realtime feedback via toast
        if (updatedOrder.status === 'PROCESSING') {
          toast.info(`Đơn hàng #${updatedOrder.orderCode} đã được nhà hàng xác nhận & đang chế biến! ☕`, {
            duration: 5000,
          });
        } else if (updatedOrder.status === 'COMPLETED') {
          toast.success(`Đơn hàng #${updatedOrder.orderCode} đã hoàn tất thành công! Cảm ơn bạn! 🎉`, {
            duration: 6000,
          });
        } else if (updatedOrder.status === 'CANCELLED') {
          toast.error(`Đơn hàng #${updatedOrder.orderCode} đã bị hủy.`, {
            duration: 5000,
          });
        } else {
          toast.message(`Đơn hàng #${updatedOrder.orderCode} cập nhật trạng thái: ${statusText}`);
        }

        // Live invalidate React Query caches for real-time UI status update without F5
        queryClient.invalidateQueries({ queryKey: ['customer-orders'] });
        queryClient.invalidateQueries({ queryKey: ['customer-order', updatedOrder.id] });
      }
    };

    socket.on('order:statusUpdated', handleOrderStatusUpdated);

    return () => {
      socket.off('order:statusUpdated', handleOrderStatusUpdated);
    };
  }, [socket, user, queryClient]);

  return (
    <div className="min-h-screen flex flex-col bg-cream font-sans antialiased text-coffee selection:bg-rust selection:text-white">
      {/* Customer Header Navigation */}
      <CustomerHeader />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>

      {/* Customer Footer */}
      <CustomerFooter />
    </div>
  );
}
