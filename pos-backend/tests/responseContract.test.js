import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import app from '../app.js';

let server;
let baseUrl;

beforeAll(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

afterAll(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

describe('HTTP response contract', () => {
  it('returns the canonical key set for the health endpoint', async () => {
    const response = await fetch(`${baseUrl}/`);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(Object.keys(body)).toEqual([
      'success',
      'message',
      'data',
      'errors',
      'meta',
    ]);
    expect(body).toEqual({
      success: true,
      message: 'POS API is running 🚀',
      data: { status: 'ok' },
      errors: null,
      meta: null,
    });
  });

  it('returns the canonical error contract for unknown routes', async () => {
    const response = await fetch(`${baseUrl}/missing-route`);
    const body = await response.json();

    expect(response.status).toBe(404);
    expect(Object.keys(body)).toEqual([
      'success',
      'message',
      'data',
      'errors',
      'meta',
    ]);
    expect(body.success).toBe(false);
    expect(body.data).toBeNull();
    expect(body.meta).toBeNull();
    expect(body.errors).toEqual([
      {
        code: 'ROUTE_NOT_FOUND',
        field: null,
        message: 'Route /missing-route không tồn tại',
      },
    ]);
  });

  it('returns structured field errors for Joi validation failures', async () => {
    const response = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({}),
    });
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(Object.keys(body)).toEqual([
      'success',
      'message',
      'data',
      'errors',
      'meta',
    ]);
    expect(body.message).toBe('Dữ liệu không hợp lệ.');
    expect(body.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: 'VALIDATION_ERROR', field: 'email' }),
        expect.objectContaining({ code: 'VALIDATION_ERROR', field: 'password' }),
      ])
    );
  });

  it('validates route params before the controller', async () => {
    const response = await fetch(`${baseUrl}/api/v1/categories/not-an-id`);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.errors).toEqual([
      expect.objectContaining({ code: 'VALIDATION_ERROR', field: 'id' }),
    ]);
  });
  it('rejects unsupported active PaymentAccount query types', async () => {
    const response = await fetch(`${baseUrl}/api/v1/payment-accounts/active?type=CARD`);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.errors).toEqual([
      expect.objectContaining({ code: 'VALIDATION_ERROR', field: 'type' }),
    ]);
  });

  it('uses the canonical contract for authentication errors', async () => {
    const response = await fetch(`${baseUrl}/api/v1/auth/me`);
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(Object.keys(body)).toEqual([
      'success',
      'message',
      'data',
      'errors',
      'meta',
    ]);
    expect(body.errors[0]).toMatchObject({
      code: 'UNAUTHORIZED',
      field: null,
    });
  });

  it('uses the canonical contract for global parser errors', async () => {
    const response = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{invalid-json',
    });
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(Object.keys(body)).toEqual([
      'success',
      'message',
      'data',
      'errors',
      'meta',
    ]);
    expect(body.success).toBe(false);
    expect(body.data).toBeNull();
  });});