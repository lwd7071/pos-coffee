import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ list: vi.fn(), active: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn() }));
vi.mock('../src/services/paymentAccountService.js', () => ({
  getPaymentAccounts: mocks.list,
  getActivePaymentAccounts: mocks.active,
  createPaymentAccount: mocks.create,
  updatePaymentAccount: mocks.update,
  deletePaymentAccount: mocks.remove,
}));
vi.mock('../src/modules/accessPolicy/index.js', () => ({ getAccessPolicy: () => ({ authenticate: async () => ({ id: 1, roles: ['ADMIN'] }), hasAnyRole: (identity, roles) => identity.roles.some(role => roles.includes(role)) }) }));
vi.mock('../src/middlewares/authRateLimit.js', () => ({
  consumeAuthenticatedTraffic: async () => ({ remaining: 99 }),
  authRateLimit: () => (_req, _res, next) => next(),
  loginRateLimit: (_req, _res, next) => next(),
  registerRateLimit: (_req, _res, next) => next(),
  refreshRateLimit: (_req, _res, next) => next(),
}));
vi.mock('../src/middlewares/uploadMiddleware.js', () => ({
  uploadSingleImage: () => (req, _res, next) => { if (req.headers['x-test-image']) req.file = { originalname: 'qr.png', mimetype: 'image/png', buffer: Buffer.from('qr'), size: 2 }; next(); },
  parseJsonField: () => (_req, _res, next) => next(),
}));
vi.mock('../src/modules/storage/runtime.js', () => ({ getStorageModule: () => ({ upload: async () => '/qr/test.png', delete: async () => undefined }) }));

let server; let baseUrl;
beforeAll(async () => { const { default: app } = await import('../app.js'); await new Promise(resolve => { server = app.listen(0, '127.0.0.1', () => { baseUrl = `http://127.0.0.1:${server.address().port}/api/v1/payment-accounts`; resolve(); }); }); });
afterAll(async () => { if (server) await new Promise(resolve => server.close(resolve)); });
beforeEach(() => vi.clearAllMocks());
const auth = { authorization: 'Bearer admin', 'content-type': 'application/json' };

describe('PaymentAccount HTTP contract', () => {
  it('returns the public active QR account array', async () => {
    mocks.active.mockResolvedValue([{ id: 2, type: 'MOMO', qrImageUrl: '/qr/momo.png' }]);
    const response = await fetch(`${baseUrl}/active`); const body = await response.json();
    expect(response.status).toBe(200); expect(body.data).toEqual([{ id: 2, type: 'MOMO', qrImageUrl: '/qr/momo.png' }]);
  });

  it('creates a MOMO static QR account through the Admin route', async () => {
    mocks.create.mockImplementation(async data => ({ id: 3, ...data, isUsed: false }));
    const response = await fetch(baseUrl, { method: 'POST', headers: { ...auth, 'x-test-image': '1' }, body: JSON.stringify({ type: 'MOMO', accountName: 'POS', accountNumber: '0901234567', isActive: true }) });
    const body = await response.json(); expect(response.status).toBe(201); expect(body.data).toMatchObject({ type: 'MOMO', qrImageUrl: '/qr/test.png', isUsed: false });
  });

  it('surfaces immutable update and delete conflicts for a used account', async () => {
    const conflict = Object.assign(new Error('used account'), { status: 409 });
    mocks.update.mockRejectedValue(conflict); mocks.remove.mockRejectedValue(conflict);
    const update = await fetch(`${baseUrl}/5`, { method: 'PUT', headers: auth, body: JSON.stringify({ accountName: 'Changed' }) });
    const remove = await fetch(`${baseUrl}/5`, { method: 'DELETE', headers: auth });
    expect(update.status).toBe(409); expect(remove.status).toBe(409);
  });
});
