import React, { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import Sidebar from './Sidebar.jsx';
import Header from './Header.jsx';
import { useAuthStore } from '../../stores/authStore.js';
import { useSocketStore } from '../../stores/socketStore.js';

export default function AppLayout() {
  const queryClient = useQueryClient();
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  
  const { socket, connectSocket, disconnectSocket } = useSocketStore();

  // Connect/disconnect socket based on authentication status
  useEffect(() => {
    if (token) {
      connectSocket(token);
    }
    return () => {
      disconnectSocket();
    };
  }, [token, connectSocket, disconnectSocket]);

  // Set up global socket listeners
  useEffect(() => {
    if (!socket) return;

    socket.on('table:statusUpdated', () => {
      // Invalidate tables queries
      queryClient.invalidateQueries({ queryKey: ['tables'] });
    });

    socket.on('stock:lowAlert', (alerts) => {
      // Only alert ADMIN or STAFF
      const userRoles = user?.roles || [];
      const hasAccess = userRoles.includes('ADMIN') || userRoles.includes('STAFF');
      if (hasAccess && Array.isArray(alerts)) {
        alerts.forEach((ing) => {
          toast.warning(`Cảnh báo: Nguyên liệu "${ing.name}" sắp hết! (Tồn: ${ing.currentStock} < Hạn mức: ${ing.minStock})`);
        });
      }
    });

    return () => {
      socket.off('table:statusUpdated');
      socket.off('stock:lowAlert');
    };
  }, [socket, queryClient, user]);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-cream">
      {/* Sidebar Navigation */}
      <Sidebar />

      {/* Main Container */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Header Bar */}
        <Header />

        {/* Dynamic Page Content */}
        <main className="flex-1 overflow-y-auto p-6 bg-cream">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
