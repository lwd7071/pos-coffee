import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createServer } from 'node:http';
import jwt from 'jsonwebtoken';
import { io as createClient } from 'socket.io-client';

const users = vi.hoisted(() => new Map([
  ['customer-1', {
    id: 'customer-1',
    name: 'Customer One',
    email: 'customer-1@example.com',
    phone: null,
    status: 'ACTIVE',
    roles: [{ role: { name: 'USER' } }],
  }],
  ['customer-2', {
    id: 'customer-2',
    name: 'Customer Two',
    email: 'customer-2@example.com',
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
const { createRealtimeDelivery } = await import(
  '../src/modules/realtimeDelivery/index.js'
);

describe('Realtime order delivery', () => {
  let httpServer;
  let io;
  let baseUrl;
  let delivery;
  const clients = [];

  beforeAll(async () => {
    process.env.JWT_SECRET = 'phase-9-delivery-secret';
    httpServer = createServer();
    io = initSocket(httpServer);
    registerSocketEvents(io);
    delivery = createRealtimeDelivery({ io });
    await new Promise(resolve => httpServer.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${httpServer.address().port}`;
  });

  afterAll(async () => {
    clients.forEach(client => client.disconnect());
    await io.close();
  });

  const connectAs = userId => new Promise((resolve, reject) => {
    const client = createClient(baseUrl, {
      auth: {
        token: jwt.sign({ userId }, process.env.JWT_SECRET),
      },
      transports: ['websocket'],
      reconnection: false,
    });
    clients.push(client);
    client.once('connect', () => resolve(client));
    client.once('connect_error', reject);
  });

  it('delivers a minimal status DTO only to the owner and staff room', async () => {
    const owner = await connectAs('customer-1');
    const otherCustomer = await connectAs('customer-2');
    const staff = await connectAs('staff-1');
    const received = {
      owner: [],
      otherCustomer: [],
      staff: [],
    };
    owner.on('order:statusUpdated', data => received.owner.push(data));
    otherCustomer.on(
      'order:statusUpdated',
      data => received.otherCustomer.push(data)
    );
    staff.on('order:statusUpdated', data => received.staff.push(data));

    delivery.orderStatusUpdated({
      id: 'order-1',
      orderCode: 'ORD-001',
      status: 'READY',
      customerId: 'customer-1',
      total: 125000,
      productIngredients: [{ secret: true }],
      updatedAt: new Date('2026-07-25T12:00:00.000Z'),
    });
    await new Promise(resolve => setTimeout(resolve, 50));

    const expectedDto = {
      id: 'order-1',
      orderCode: 'ORD-001',
      status: 'READY',
      customerId: 'customer-1',
    };
    expect(received).toEqual({
      owner: [expectedDto],
      otherCustomer: [],
      staff: [expectedDto],
    });
  });

  it('delivers a new-order DTO only to the owner and staff room', async () => {
    const owner = await connectAs('customer-1');
    const otherCustomer = await connectAs('customer-2');
    const staff = await connectAs('staff-1');
    const received = {
      owner: [],
      otherCustomer: [],
      staff: [],
    };
    owner.on('order:new', data => received.owner.push(data));
    otherCustomer.on('order:new', data => received.otherCustomer.push(data));
    staff.on('order:new', data => received.staff.push(data));

    delivery.orderCreated({
      id: 'order-2',
      orderCode: 'ORD-002',
      status: 'PENDING',
      customerId: 'customer-1',
      total: 89000,
      orderItems: [{ product: { costPerUnit: 1 } }],
    });
    await new Promise(resolve => setTimeout(resolve, 50));

    const expectedDto = {
      id: 'order-2',
      orderCode: 'ORD-002',
      status: 'PENDING',
      customerId: 'customer-1',
    };
    expect(received).toEqual({
      owner: [expectedDto],
      otherCustomer: [],
      staff: [expectedDto],
    });
  });
  it('keeps operational table and stock events inside the staff room', async () => {
    const customer = await connectAs('customer-1');
    const staff = await connectAs('staff-1');
    const received = {
      customer: [],
      staff: [],
    };
    customer.on('table:statusUpdated', data => received.customer.push(data));
    customer.on('stock:lowAlert', data => received.customer.push(data));
    staff.on('table:statusUpdated', data => received.staff.push(data));
    staff.on('stock:lowAlert', data => received.staff.push(data));

    delivery.tableStatusUpdated({
      id: 'table-1',
      status: 'OCCUPIED',
      tableName: 'Private operational name',
    });
    delivery.stockLow([
      {
        id: 'ingredient-1',
        name: 'Coffee beans',
        currentStock: 2,
        minStock: 5,
        unit: 'kg',
        supplierCost: 500000,
      },
    ]);
    await new Promise(resolve => setTimeout(resolve, 50));

    expect(received).toEqual({
      customer: [],
      staff: [
        { id: 'table-1', status: 'OCCUPIED' },
        [{
          id: 'ingredient-1',
          name: 'Coffee beans',
          currentStock: 2,
          minStock: 5,
          unit: 'kg',
        }],
      ],
    });
  });});
