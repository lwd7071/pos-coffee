import { beforeEach, describe, expect, it, vi } from 'vitest';

const socketDouble = vi.hoisted(() => {
  const handlers = {};
  return {
    handlers,
    socket: {
      connected: false,
      on: vi.fn((event, handler) => {
        handlers[event] = handler;
      }),
      disconnect: vi.fn(),
    },
    io: vi.fn(),
  };
});

vi.mock('socket.io-client', () => ({
  io: socketDouble.io,
}));

socketDouble.io.mockReturnValue(socketDouble.socket);

const { useSocketStore } = await import('./socketStore.js');

describe('authenticated socket store', () => {
  beforeEach(() => {
    Object.keys(socketDouble.handlers).forEach(key => {
      delete socketDouble.handlers[key];
    });
    socketDouble.io.mockClear();
    socketDouble.socket.disconnect.mockClear();
    useSocketStore.setState({
      socket: null,
      isConnected: false,
      connectionError: null,
    });
  });

  it('sends the access token and exposes an authorization handshake error', () => {
    useSocketStore.getState().connectSocket('access-token');

    expect(socketDouble.io).toHaveBeenCalledWith(
      'http://localhost:3000',
      expect.objectContaining({
        auth: { token: 'access-token' },
      })
    );

    socketDouble.handlers.connect_error({
      message: 'Access token has expired.',
      data: { code: 'ACCESS_TOKEN_EXPIRED' },
    });

    expect(useSocketStore.getState()).toMatchObject({
      isConnected: false,
      connectionError: {
        code: 'ACCESS_TOKEN_EXPIRED',
        message: 'Access token has expired.',
      },
    });
  });
});
