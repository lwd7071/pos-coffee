import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import jwt from 'jsonwebtoken';

vi.mock('../src/config/prisma.js', () => ({
  default: {
    user: {
      findFirst: vi.fn(),
    },
    product: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
    },
    order: {
      findMany: vi.fn(),
      count: vi.fn(),
      findUnique: vi.fn(),
    },
    address: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
    },
    $transaction: vi.fn(async (operations) => Promise.all(operations)),
  },
}));

vi.mock('../src/middlewares/uploadMiddleware.js', () => ({
  uploadSingleImage: () => (_req, _res, next) => next(),
  parseJsonField: () => (_req, _res, next) => next(),
  uploadToSupabase: vi.fn(),
  deleteFromSupabase: vi.fn(),
}));

import prisma from '../src/config/prisma.js';
import app from '../app.js';

let server;
let baseUrl;

const authenticatedUser = (roles) => ({
  id: 41,
  name: 'RBAC Test User',
  email: 'rbac@example.com',
  phone: null,
  status: 'ACTIVE',
  roles: roles.map((name) => ({ role: { name } })),
});

const tokenFor = (roles) => {
  prisma.user.findFirst.mockResolvedValueOnce(authenticatedUser(roles));
  return jwt.sign({ userId: 41 }, process.env.JWT_SECRET);
};

const postInvalidBody = (path, roles) =>
  fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${tokenFor(roles)}`,
    },
    body: JSON.stringify({}),
  });

beforeAll(async () => {
  process.env.JWT_SECRET ||= 'phase4-rbac-test-secret';
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

beforeEach(() => {
  prisma.user.findFirst.mockReset();
  prisma.product.findFirst.mockReset();
  prisma.product.findMany.mockReset();
  prisma.product.count.mockReset();
  prisma.order.findMany.mockReset();
  prisma.order.count.mockReset();
  prisma.order.findUnique.mockReset();
  prisma.address.findMany.mockReset();
  prisma.address.findFirst.mockReset();
  prisma.$transaction.mockClear();
});

afterAll(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

describe('HTTP authorization matrix', () => {
  it('denies STAFF category creation because Category is ADMIN-owned master data', async () => {
    const response = await postInvalidBody('/api/v1/categories', ['STAFF']);
    const body = await response.json();

    expect(response.status).toBe(403);
    expect(body).toMatchObject({
      success: false,
      data: null,
      errors: [
        expect.objectContaining({
          code: 'FORBIDDEN',
        }),
      ],
    });
  });

  it('denies USER and USER+STAFF category creation', async () => {
    for (const roles of [['USER'], ['USER', 'STAFF']]) {
      const response = await postInvalidBody('/api/v1/categories', roles);
      expect(response.status).toBe(403);
    }
  });

  it('allows ADMIN through category authorization to request validation', async () => {
    const response = await postInvalidBody('/api/v1/categories', ['ADMIN']);
    expect(response.status).toBe(400);
  });

  it('allows STAFF, ADMIN and USER+STAFF through operational stock import authorization', async () => {
    for (const roles of [['STAFF'], ['ADMIN'], ['USER', 'STAFF']]) {
      const response = await postInvalidBody('/api/v1/stock/imports', roles);
      expect(response.status).toBe(400);
    }
  });

  it('denies USER access to operational stock import', async () => {
    const response = await postInvalidBody('/api/v1/stock/imports', ['USER']);
    expect(response.status).toBe(403);
  });

  it('requires authentication before category or stock authorization', async () => {
    for (const path of ['/api/v1/categories', '/api/v1/stock/imports']) {
      const response = await fetch(`${baseUrl}${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({}),
      });
      expect(response.status).toBe(401);
    }
  });

  it('rejects a client-supplied customerId before an order query can run', async () => {
    const response = await fetch(`${baseUrl}/api/v1/orders?customerId=999`, {
      headers: { authorization: `Bearer ${tokenFor(['USER'])}` },
    });

    expect(response.status).toBe(400);
    expect(prisma.order.findMany).not.toHaveBeenCalled();
  });

  it('returns only the authenticated USER orders', async () => {
    const ownOrder = { id: 101, customerId: 41, orderCode: 'OWN-101' };
    const otherOrder = { id: 202, customerId: 999, orderCode: 'OTHER-202' };
    prisma.order.findMany.mockImplementation(({ where }) =>
      Promise.resolve(where.customerId === 41 ? [ownOrder] : [ownOrder, otherOrder])
    );
    prisma.order.count.mockResolvedValue(1);

    const response = await fetch(`${baseUrl}/api/v1/orders`, {
      headers: { authorization: `Bearer ${tokenFor(['USER'])}` },
    });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data.map(({ id }) => id)).toEqual([101]);
  });

  it('lets a USER+STAFF account use STAFF order visibility', async () => {
    const orders = [
      { id: 101, customerId: 41, orderCode: 'OWN-101' },
      { id: 202, customerId: 999, orderCode: 'OTHER-202' },
    ];
    prisma.order.findMany.mockResolvedValue(orders);
    prisma.order.count.mockResolvedValue(orders.length);

    const response = await fetch(`${baseUrl}/api/v1/orders`, {
      headers: { authorization: `Bearer ${tokenFor(['USER', 'STAFF'])}` },
    });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data.map(({ id }) => id)).toEqual([101, 202]);
  });

  it('denies a USER reading another customer order detail', async () => {
    prisma.order.findUnique.mockResolvedValue({
      id: 202,
      customerId: 999,
      orderCode: 'OTHER-202',
    });

    const response = await fetch(`${baseUrl}/api/v1/orders/202`, {
      headers: { authorization: `Bearer ${tokenFor(['USER'])}` },
    });

    expect(response.status).toBe(403);
  });

  it('returns only addresses scoped to the authenticated identity', async () => {
    const ownAddress = { id: 301, userId: 41, addressDetail: 'Own address' };
    const otherAddress = { id: 302, userId: 999, addressDetail: 'Other address' };
    prisma.address.findMany.mockImplementation(({ where }) =>
      Promise.resolve(where.userId === 41 ? [ownAddress] : [ownAddress, otherAddress])
    );

    const response = await fetch(`${baseUrl}/api/v1/addresses`, {
      headers: { authorization: `Bearer ${tokenFor(['USER'])}` },
    });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data.map(({ id }) => id)).toEqual([301]);
  });

  it('does not let a USER delete another identity address', async () => {
    prisma.address.findFirst.mockResolvedValue(null);

    const response = await fetch(`${baseUrl}/api/v1/addresses/302`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${tokenFor(['USER'])}` },
    });

    expect(response.status).toBe(404);
  });
  it('projects a public Product DTO even if persistence returns recipe and cost fields', async () => {
    prisma.product.findFirst.mockResolvedValue({
      id: 7,
      categoryId: 3,
      name: 'Coffee',
      description: 'Public description',
      price: 45000,
      status: 'ACTIVE',
      imageUrl: '/coffee.jpg',
      deletedAt: null,
      createdAt: '2026-07-24T00:00:00.000Z',
      updatedAt: '2026-07-24T01:00:00.000Z',
      category: { id: 3, name: 'Drinks' },
      costPerUnit: 12000,
      productIngredients: [
        {
          quantityUsed: 1,
          ingredient: { id: 9, name: 'Beans', costPerUnit: 12000 },
        },
      ],
    });

    const response = await fetch(`${baseUrl}/api/v1/products/7`);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data).toEqual({
      id: 7,
      categoryId: 3,
      name: 'Coffee',
      description: 'Public description',
      price: 45000,
      status: 'ACTIVE',
      imageUrl: '/coffee.jpg',
      createdAt: '2026-07-24T00:00:00.000Z',
      updatedAt: '2026-07-24T01:00:00.000Z',
      category: { id: 3, name: 'Drinks' },
    });
  });
  it('uses the same public Product projection for list responses', async () => {
    prisma.product.findMany.mockResolvedValue([
      {
        id: 8,
        categoryId: 3,
        name: 'Tea',
        description: null,
        price: 35000,
        status: 'ACTIVE',
        imageUrl: null,
        deletedAt: null,
        createdAt: null,
        updatedAt: null,
        category: { id: 3, name: 'Drinks' },
        costPerUnit: 8000,
        productIngredients: [{ ingredient: { costPerUnit: 8000 } }],
      },
    ]);
    prisma.product.count.mockResolvedValue(1);

    const response = await fetch(`${baseUrl}/api/v1/products`);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data).toEqual([
      {
        id: 8,
        categoryId: 3,
        name: 'Tea',
        description: null,
        price: 35000,
        status: 'ACTIVE',
        imageUrl: null,
        createdAt: null,
        updatedAt: null,
        category: { id: 3, name: 'Drinks' },
      },
    ]);
  });});
