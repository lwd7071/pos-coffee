import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import jwt from 'jsonwebtoken';

vi.mock('../src/config/prisma.js', () => ({
  default: {
    user: { findFirst: vi.fn() },
    review: {
      findMany: vi.fn(),
      count: vi.fn(),
      groupBy: vi.fn(),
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

vi.mock('../src/services/aiReviewService.js', () => ({
  generateReviewReport: vi.fn(),
}));

import prisma from '../src/config/prisma.js';
import app from '../app.js';
import { generateReviewReport } from '../src/services/aiReviewService.js';

let server;
let baseUrl;

const tokenFor = (roles = ['ADMIN']) => {
  prisma.user.findFirst.mockResolvedValueOnce({
    id: 1,
    name: 'Admin',
    email: 'admin@example.com',
    phone: null,
    status: 'ACTIVE',
    roles: roles.map((name) => ({ role: { name } })),
  });
  return jwt.sign({ userId: 1 }, process.env.JWT_SECRET);
};

beforeAll(async () => {
  process.env.JWT_SECRET ||= 'admin-review-http-test-secret';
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

describe('GET /admin/reviews', () => {
  it('lists reviews with rating/date filters, pagination and newest-first sorting', async () => {
    const review = {
      id: 8,
      orderId: 12,
      customerId: 41,
      rating: 'SATISFIED',
      comment: 'Rất ngon',
      createdAt: new Date('2026-08-02T03:00:00.000Z'),
      order: { id: 12, orderCode: 'ORD-12' },
      customer: { id: 41, name: 'Lan', email: 'lan@example.com' },
    };
    prisma.review.findMany.mockResolvedValue([review]);
    prisma.review.count.mockResolvedValue(1);

    const response = await fetch(
      `${baseUrl}/admin/reviews?rating=SATISFIED&startDate=2026-08-01&endDate=2026-08-02&page=2&limit=5`,
      { headers: { authorization: `Bearer ${tokenFor()}` } }
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data).toHaveLength(1);
    expect(body.data[0]).toMatchObject({
      id: 8,
    });
    expect(body.meta.pagination).toEqual({ page: 2, limit: 5, total: 1, totalPages: 1 });
    expect(prisma.review.findMany).toHaveBeenCalledWith({
      where: {
        rating: 'SATISFIED',
        createdAt: {
          gte: new Date('2026-08-01T00:00:00+07:00'),
          lte: new Date('2026-08-02T23:59:59+07:00'),
        },
      },
      skip: 5,
      take: 5,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        orderId: true,
        customerId: true,
        rating: true,
        comment: true,
        createdAt: true,
        order: { select: { id: true, orderCode: true } },
        customer: { select: { id: true, name: true, email: true } },
      },
    });
  });
  it('requires authentication', async () => {
    const response = await fetch(`${baseUrl}/admin/reviews`);

    expect(response.status).toBe(401);
    expect(prisma.review.findMany).not.toHaveBeenCalled();
  });
  it('rejects authenticated non-admin users', async () => {
    const response = await fetch(`${baseUrl}/admin/reviews`, {
      headers: { authorization: `Bearer ${tokenFor(['USER'])}` },
    });

    expect(response.status).toBe(403);
    expect(prisma.review.findMany).not.toHaveBeenCalled();
  });
  it('rejects a full ISO timestamp because dates must be YYYY-MM-DD', async () => {
    const response = await fetch(`${baseUrl}/admin/reviews?startDate=2026-08-01T00:00:00Z`, {
      headers: { authorization: `Bearer ${tokenFor()}` },
    });
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.errors).toContainEqual({
      code: 'VALIDATION_ERROR',
      field: 'startDate',
      message: 'startDate phải có định dạng YYYY-MM-DD.',
    });
    expect(prisma.review.findMany).not.toHaveBeenCalled();
  });
  it('rejects a calendar date that does not exist', async () => {
    const response = await fetch(`${baseUrl}/admin/reviews?startDate=2026-02-30`, {
      headers: { authorization: `Bearer ${tokenFor()}` },
    });
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.errors).toContainEqual({
      code: 'VALIDATION_ERROR',
      field: 'startDate',
      message: 'startDate phải là ngày hợp lệ theo định dạng YYYY-MM-DD.',
    });
  });
  it('rejects endDate before startDate', async () => {
    const response = await fetch(`${baseUrl}/admin/reviews?startDate=2026-08-02&endDate=2026-08-01`, {
      headers: { authorization: `Bearer ${tokenFor()}` },
    });
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.errors[0]).toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'endDate phải cùng ngày hoặc sau startDate.',
    });
  });
  it('rejects an unsupported rating with a specific message', async () => {
    const response = await fetch(`${baseUrl}/admin/reviews?rating=HAPPY`, {
      headers: { authorization: `Bearer ${tokenFor()}` },
    });
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.errors).toContainEqual({
      code: 'VALIDATION_ERROR',
      field: 'rating',
      message: 'rating phải là một trong: SATISFIED, NEUTRAL, UNSATISFIED.',
    });
  });
});
describe('GET /admin/reviews/analytics', () => {
  it('returns counts and percentages for one date range overview', async () => {
    prisma.review.groupBy.mockResolvedValue([
      { rating: 'SATISFIED', _count: { _all: 3 } },
      { rating: 'NEUTRAL', _count: { _all: 1 } },
      { rating: 'UNSATISFIED', _count: { _all: 1 } },
    ]);

    const response = await fetch(
      `${baseUrl}/admin/reviews/analytics?startDate=2026-08-01&endDate=2026-08-02`,
      { headers: { authorization: `Bearer ${tokenFor()}` } }
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data).toEqual({
      total: 5,
      counts: { SATISFIED: 3, NEUTRAL: 1, UNSATISFIED: 1 },
      percentages: { SATISFIED: 60, NEUTRAL: 20, UNSATISFIED: 20 },
    });
    expect(prisma.review.groupBy).toHaveBeenCalledWith({
      by: ['rating'],
      where: {
        createdAt: {
          gte: new Date('2026-08-01T00:00:00+07:00'),
          lte: new Date('2026-08-02T23:59:59+07:00'),
        },
      },
      _count: { _all: true },
    });
    expect(generateReviewReport).not.toHaveBeenCalled();
  });
  
  it('returns an on-demand AI report from at most 50 newest comments', async () => {
    prisma.review.groupBy.mockResolvedValue([
      { rating: 'SATISFIED', _count: { _all: 3 } },
      { rating: 'NEUTRAL', _count: { _all: 1 } },
      { rating: 'UNSATISFIED', _count: { _all: 1 } },
    ]);
    prisma.review.findMany.mockResolvedValue([
      { rating: 'SATISFIED', comment: 'Rất ngon' },
      { rating: 'UNSATISFIED', comment: 'Dở' }
    ]);
    generateReviewReport.mockResolvedValue({
      summary: 'Nhìn chung ổn',
      strengths: ['Ngon'],
      weaknesses: ['Dở'],
      recommendation: 'Cải thiện'
    });

    const response = await fetch(
      `${baseUrl}/admin/reviews/analytics?startDate=2026-08-01&endDate=2026-08-02&generateReport=true`,
      { headers: { authorization: `Bearer ${tokenFor()}` } }
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data).toMatchObject({
      aiReport: {
        summary: 'Nhìn chung ổn',
        strengths: ['Ngon'],
        weaknesses: ['Dở'],
        recommendation: 'Cải thiện',
      },
      aiReportError: false,
      aiReportMeta: { sampleSize: 2, sampleLimit: 50 },
    });
    expect(body.data.report).toBeUndefined();
    expect(prisma.review.findMany).toHaveBeenCalledWith({
      where: {
        createdAt: {
          gte: new Date('2026-08-01T00:00:00+07:00'),
          lte: new Date('2026-08-02T23:59:59+07:00'),
        },
        comment: { not: null },
      },
      select: { rating: true, comment: true },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    expect(generateReviewReport).toHaveBeenCalledWith({
      period: '01/08/2026 - 02/08/2026',
      totalReviews: 5,
      counts: { SATISFIED: 3, NEUTRAL: 1, UNSATISFIED: 1 },
      comments: [
        { rating: 'SATISFIED', comment: 'Rất ngon' },
        { rating: 'UNSATISFIED', comment: 'Dở' }
      ]
    });
  });

  it('handles AI failure gracefully without crashing', async () => {
    prisma.review.groupBy.mockResolvedValue([{ rating: 'SATISFIED', _count: { _all: 1 } }]);
    prisma.review.findMany.mockResolvedValue([{ rating: 'SATISFIED', comment: 'Ngon' }]);
    generateReviewReport.mockResolvedValue(null); // AI fails or times out

    const response = await fetch(
      `${baseUrl}/admin/reviews/analytics?generateReport=true`,
      { headers: { authorization: `Bearer ${tokenFor()}` } }
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data).toMatchObject({
      aiReport: null,
      aiReportError: true,
      aiReportMeta: { sampleSize: 1, sampleLimit: 50 },
    });
  });
  it('skips Groq when the selected range has no non-blank comments', async () => {
    prisma.review.groupBy.mockResolvedValue([]);
    prisma.review.findMany.mockResolvedValue([
      { rating: 'NEUTRAL', comment: '   ' },
    ]);

    const response = await fetch(
      baseUrl + '/admin/reviews/analytics?generateReport=true',
      { headers: { authorization: 'Bearer ' + tokenFor() } }
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data).toMatchObject({
      aiReport: null,
      aiReportError: false,
      aiReportMeta: { sampleSize: 0, sampleLimit: 50 },
    });
    expect(generateReviewReport).not.toHaveBeenCalled();
  });
  it('returns zero counts and percentages instead of NaN for an empty dataset', async () => {
    prisma.review.groupBy.mockResolvedValue([]);

    const response = await fetch(`${baseUrl}/admin/reviews/analytics`, {
      headers: { authorization: `Bearer ${tokenFor()}` },
    });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data).toEqual({
      total: 0,
      counts: { SATISFIED: 0, NEUTRAL: 0, UNSATISFIED: 0 },
      percentages: { SATISFIED: 0, NEUTRAL: 0, UNSATISFIED: 0 },
    });
    expect(JSON.stringify(body)).not.toContain('NaN');
  });
  it('rejects period, rating and pagination because analytics only accepts date bounds', async () => {
    for (const query of ['period=monthly', 'rating=SATISFIED', 'page=1', 'generateReport=maybe']) {
      const response = await fetch(`${baseUrl}/admin/reviews/analytics?${query}`, {
        headers: { authorization: `Bearer ${tokenFor()}` },
      });
      expect(response.status).toBe(400);
    }
    expect(prisma.review.groupBy).not.toHaveBeenCalled();
  });
  it('applies the same date-only validation to analytics', async () => {
    const response = await fetch(
      `${baseUrl}/admin/reviews/analytics?startDate=2026-08-01T00:00:00Z`,
      { headers: { authorization: `Bearer ${tokenFor()}` } }
    );
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.errors).toContainEqual({
      code: 'VALIDATION_ERROR',
      field: 'startDate',
      message: 'startDate phải có định dạng YYYY-MM-DD.',
    });
  });
});