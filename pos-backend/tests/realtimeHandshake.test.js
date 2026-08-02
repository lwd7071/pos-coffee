import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createServer } from 'node:http';
import { io as createClient } from 'socket.io-client';
import { initSocket } from '../src/config/socket.js';
import registerSocketEvents from '../src/socket/index.js';

describe('Realtime JWT handshake', () => {
  let httpServer;
  let io;
  let baseUrl;

  beforeAll(async () => {
    httpServer = createServer();
    io = initSocket(httpServer);
    registerSocketEvents(io);
    await new Promise(resolve => httpServer.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${httpServer.address().port}`;
  });

  afterAll(async () => {
    await io.close();
  });

  it('rejects a connection without an access JWT', async () => {
    const client = createClient(baseUrl, {
      transports: ['websocket'],
      reconnection: false,
    });
    const outcome = await new Promise(resolve => {
      client.once('connect', () => resolve({ connected: true }));
      client.once('connect_error', error =>
        resolve({ connected: false, code: error.data?.code })
      );
    });
    client.disconnect();

    expect(outcome).toEqual({
      connected: false,
      code: 'UNAUTHORIZED',
    });
  });
});
