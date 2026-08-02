import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createServer } from 'node:http';
import jwt from 'jsonwebtoken';
import { io as createClient } from 'socket.io-client';

const users = vi.hoisted(() => new Map([
  ['customer-1', {
    id: 'customer-1',
    name: 'Customer One',
    email: 'customer@example.com',
    phone: null,
    status: 'ACTIVE',
    roles: [{ role: { name: 'USER' } }],
  }],
  ['staff-1', {
    id: 'staff-1',
    name: 'Staff One',
    email: 'staff@example.com',
    phone: null,
    status: 'ACTIVE',
    roles: [{ role: { name: 'STAFF' } }],
  }],
]));

vi.mock('../src/config/prisma.js', () => ({
  default: {
    user: {
      findFirst: vi.fn(({ where }) => users.get(where.id) || null),
    },
  },
}));

const { initSocket } = await import('../src/config/socket.js');
const { default: registerSocketEvents } = await import('../src/socket/index.js');

describe('Realtime authenticated rooms', () => {
  let httpServer;
  let io;
  let baseUrl;
  const clients = [];

  beforeAll(async () => {
    process.env.JWT_SECRET = 'phase-9-room-secret';
    httpServer = createServer();
    io = initSocket(httpServer);
    registerSocketEvents(io);
    await new Promise(resolve => httpServer.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${httpServer.address().port}`;
  });

  afterAll(async () => {
    clients.forEach(client => client.disconnect());
    await io.close();
  });

  const connectAs = userId => new Promise((resolve, reject) => {
    const token = jwt.sign({ userId }, process.env.JWT_SECRET);
    const client = createClient(baseUrl, {
      auth: { token },
      transports: ['websocket'],
      reconnection: false,
    });
    clients.push(client);
    client.once('connect', () => resolve(client));
    client.once('connect_error', reject);
  });

  it('joins each identity room and only operational roles join staff', async () => {
    const customer = await connectAs('customer-1');
    const staff = await connectAs('staff-1');
    const received = {
      customer: [],
      staff: [],
    };
    customer.on('room-probe', value => received.customer.push(value));
    staff.on('room-probe', value => received.staff.push(value));

    io.to('user:customer-1').emit('room-probe', 'customer');
    io.to('staff').emit('room-probe', 'staff');
    await new Promise(resolve => setTimeout(resolve, 50));

    expect(received).toEqual({
      customer: ['customer'],
      staff: ['staff'],
    });
  });
});
