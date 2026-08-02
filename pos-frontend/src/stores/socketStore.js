import { create } from 'zustand';
import { io } from 'socket.io-client';

export const useSocketStore = create((set, get) => ({
  socket: null,
  isConnected: false,
  connectionError: null,

  connectSocket: (token) => {
    if (get().socket) {
      if (get().socket.connected) {
        return;
      }
      get().socket.disconnect();
    }

    const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3000';
    const socketInstance = io(socketUrl, {
      auth: { token },
      autoConnect: true,
    });

    socketInstance.on('connect', () => {
      set({ isConnected: true, connectionError: null });
    });

    socketInstance.on('connect_error', (error) => {
      set({
        isConnected: false,
        connectionError: {
          code: error.data?.code || 'SOCKET_CONNECTION_ERROR',
          message: error.message,
        },
      });
    });

    socketInstance.on('disconnect', () => {
      set({ isConnected: false });
    });

    set({
      socket: socketInstance,
      isConnected: socketInstance.connected,
      connectionError: null,
    });
  },

  disconnectSocket: () => {
    const currentSocket = get().socket;
    if (currentSocket) {
      currentSocket.disconnect();
    }
    set({ socket: null, isConnected: false, connectionError: null });
  },
}));
