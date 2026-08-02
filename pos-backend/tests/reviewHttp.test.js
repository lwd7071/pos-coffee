import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import jwt from 'jsonwebtoken';

const orderIntakeFakes = vi.hoisted(() => ({ fulfillOrder: vi.fn() }));

vi.mock('../src/config/prisma.js', () => ({
  default: {
    user: { findFirst: vi.fn() },
    order: { findUnique: vi.fn() },
    review: { create: vi.fn() },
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

const authenticatedUser = (id = 41, roles = ['USER']) => ({
  id,
  name: 'Review Test User',
  email: 'review@example.com',
  phone: null,
  status: 'ACTIVE',
  roles: roles.map((name) => ({ role: { name } })),
});

const tokenFor = (id = 41, roles = ['USER']) => {
  prisma.user.findFirst.mockResolvedValueOnce(authenticatedUser(id, roles));
  return jwt.sign({ userId: id }, process.env.JWT_SECRET);
};

beforeAll(async () => {
  process.env.JWT_SECRET ||= 'review-http-test-secret';
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      baseUrl = `http://127.0.0.1:${server.address().port}/api/v1`;
      resolve();
    });
  });
});

beforeEach(() => {
  vi.clearAllMocks();
});

afterAll(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

describe('POST /orders/:id/review', () => {
  it('creates one review for the USER who owns a COMPLETED order', async () => {
    prisma.order.findUnique.mockResolvedValue({
      id: 12,
      customerId: 41,
      status: 'COMPLETED',
    });
    orderIntakeFakes.fulfillOrder.mockResolvedValue({});
    prisma.review.create.mockResolvedValue({
      id: 7,
      orderId: 12,
      customerId: 41,
      rating: 'SATISFIED',
      comment: 'Cà phê ngon.',
      createdAt: new Date('2026-08-02T03:00:00.000Z'),
    });

    const response = await fetch(`${baseUrl}/orders/12/review`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${tokenFor()}`,
      },
      body: JSON.stringify({ rating: 'SATISFIED', comment: 'Cà phê ngon.' }),
    });
    const body = await response.json();

    expect(response.status).toBe(201);
    expect(body).toMatchObject({
      success: true,
      data: {
        id: 7,
        orderId: 12,
        customerId: 41,
        rating: 'SATISFIED',
        comment: 'Cà phê ngon.',
      },
      errors: null,
    });
    expect(body.data.comment).toBe('Cà phê ngon.');
    expect(prisma.review.create).toHaveBeenCalledWith({
      data: {
        orderId: 12,
        customerId: 41,
        rating: 'SATISFIED',
        comment: 'Cà phê ngon.',
      },
      select: {
        id: true,
        orderId: true,
        customerId: true,
        rating: true,
        comment: true,
        createdAt: true,
      },
    });
  });
  it('requires authentication', async () => {
    const response = await fetch(`${baseUrl}/orders/12/review`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ rating: 'SATISFIED' }),
    });

    expect(response.status).toBe(401);
    expect(prisma.order.findUnique).not.toHaveBeenCalled();
  });
  it('rejects authenticated users without the USER role', async () => {
    const response = await fetch(`${baseUrl}/orders/12/review`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${tokenFor(9, ['ADMIN'])}`,
      },
      body: JSON.stringify({ rating: 'SATISFIED' }),
    });

    expect(response.status).toBe(403);
    expect(prisma.order.findUnique).not.toHaveBeenCalled();
  });
  it('returns 404 when the order does not exist', async () => {
    prisma.order.findUnique.mockResolvedValue(null);

    const response = await fetch(`${baseUrl}/orders/999/review`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${tokenFor()}`,
      },
      body: JSON.stringify({ rating: 'NEUTRAL' }),
    });
    const body = await response.json();

    expect(response.status).toBe(404);
    expect(body.message).toBe('Không tìm thấy đơn hàng.');
    expect(prisma.review.create).not.toHaveBeenCalled();
  });
  it('returns 403 when the order belongs to another user', async () => {
    prisma.order.findUnique.mockResolvedValue({
      id: 12,
      customerId: 99,
      status: 'COMPLETED',
    });

    const response = await fetch(`${baseUrl}/orders/12/review`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${tokenFor()}`,
      },
      body: JSON.stringify({ rating: 'UNSATISFIED' }),
    });
    const body = await response.json();

    expect(response.status).toBe(403);
    expect(body.message).toBe('Bạn chỉ có thể đánh giá đơn hàng của chính mình.');
    expect(prisma.review.create).not.toHaveBeenCalled();
  });
  it('returns 409 when the order is not COMPLETED', async () => {
    prisma.order.findUnique.mockResolvedValue({
      id: 12,
      customerId: 41,
      status: 'PROCESSING',
    });

    const response = await fetch(`${baseUrl}/orders/12/review`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${tokenFor()}`,
      },
      body: JSON.stringify({ rating: 'NEUTRAL' }),
    });
    const body = await response.json();

    expect(response.status).toBe(409);
    expect(body.message).toBe('Chỉ có thể đánh giá đơn hàng đã hoàn thành.');
    expect(prisma.review.create).not.toHaveBeenCalled();
  });
  it('maps a concurrent duplicate Prisma P2002 to 409', async () => {
    prisma.order.findUnique.mockResolvedValue({
      id: 12,
      customerId: 41,
      status: 'COMPLETED',
    });
    prisma.review.create.mockRejectedValue({ code: 'P2002' });

    const response = await fetch(`${baseUrl}/orders/12/review`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${tokenFor()}`,
      },
      body: JSON.stringify({ rating: 'SATISFIED' }),
    });
    const body = await response.json();

    expect(response.status).toBe(409);
    expect(body.message).toBe('Đơn hàng này đã được đánh giá trước đó.');
  });
  it('validates that rating is required with a specific message', async () => {
    const response = await fetch(`${baseUrl}/orders/12/review`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${tokenFor()}`,
      },
      body: JSON.stringify({ comment: 'Thiếu rating' }),
    });
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.errors).toContainEqual({
      code: 'VALIDATION_ERROR',
      field: 'rating',
      message: 'rating là bắt buộc.',
    });
    expect(prisma.order.findUnique).not.toHaveBeenCalled();
  });
  it('rejects an unsupported rating with the allowed values in the message', async () => {
    const response = await fetch(`${baseUrl}/orders/12/review`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${tokenFor()}`,
      },
      body: JSON.stringify({ rating: 'HAPPY' }),
    });
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.errors).toContainEqual({
      code: 'VALIDATION_ERROR',
      field: 'rating',
      message: 'rating phải là một trong: SATISFIED, NEUTRAL, UNSATISFIED.',
    });
  });
  it('rejects a non-string comment with a specific message', async () => {
    const response = await fetch(`${baseUrl}/orders/12/review`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${tokenFor()}`,
      },
      body: JSON.stringify({ rating: 'NEUTRAL', comment: 123 }),
    });
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.errors).toContainEqual({
      code: 'VALIDATION_ERROR',
      field: 'comment',
      message: 'comment phải là chuỗi.',
    });
  });
  it('rejects comments longer than 500 characters', async () => {
    const response = await fetch(`${baseUrl}/orders/12/review`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${tokenFor()}`,
      },
      body: JSON.stringify({ rating: 'NEUTRAL', comment: 'a'.repeat(501) }),
    });
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.errors).toContainEqual({
      code: 'VALIDATION_ERROR',
      field: 'comment',
      message: 'comment không được vượt quá 500 ký tự.',
    });
  });
  it('rejects fields outside rating and comment', async () => {
    const response = await fetch(`${baseUrl}/orders/12/review`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${tokenFor()}`,
      },
      body: JSON.stringify({ rating: 'SATISFIED', orderId: 99 }),
    });
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.errors).toContainEqual({
      code: 'VALIDATION_ERROR',
      field: 'orderId',
      message: 'Không chấp nhận field orderId.',
    });
    expect(prisma.order.findUnique).not.toHaveBeenCalled();
  });
  it('rejects an invalid order id before querying Prisma', async () => {
    const response = await fetch(`${baseUrl}/orders/not-a-number/review`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${tokenFor()}`,
      },
      body: JSON.stringify({ rating: 'SATISFIED' }),
    });
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.errors[0]).toMatchObject({
      code: 'VALIDATION_ERROR',
      field: 'id',
    });
    expect(prisma.order.findUnique).not.toHaveBeenCalled();
  });
});