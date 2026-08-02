import prisma from '../config/prisma.js';
import { generateReviewReport } from './aiReviewService.js';

const reviewListSelect = {
  id: true,
  orderId: true,
  customerId: true,
  rating: true,
  comment: true,
  createdAt: true,
  order: { select: { id: true, orderCode: true } },
  customer: { select: { id: true, name: true, email: true } },
};

export const buildReviewWhere = ({ rating, startDate, endDate } = {}) => {
  const where = {};
  if (rating) where.rating = rating;
  if (startDate || endDate) {
    where.createdAt = {};
    if (startDate) where.createdAt.gte = new Date(`${startDate}T00:00:00+07:00`);
    if (endDate) where.createdAt.lte = new Date(`${endDate}T23:59:59+07:00`);
  }
  return where;
};

export const listReviews = async (filters, { skip, limit }) => {
  const where = buildReviewWhere(filters);
  const [reviews, total] = await prisma.$transaction([
    prisma.review.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: reviewListSelect,
    }),
    prisma.review.count({ where }),
  ]);

  return { reviews, total };
};
const RATING_KEYS = ['SATISFIED', 'NEUTRAL', 'UNSATISFIED'];

export const getReviewAnalytics = async (filters) => {
  const groups = await prisma.review.groupBy({
    by: ['rating'],
    where: buildReviewWhere(filters),
    _count: { _all: true },
  });

  const counts = Object.fromEntries(RATING_KEYS.map((rating) => [rating, 0]));
  for (const group of groups) {
    if (Object.prototype.hasOwnProperty.call(counts, group.rating)) {
      counts[group.rating] = group._count._all;
    }
  }

  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
  const percentages = Object.fromEntries(
    RATING_KEYS.map((rating) => [
      rating,
      total === 0 ? 0 : Number(((counts[rating] / total) * 100).toFixed(2)),
    ])
  );

  const analytics = { total, counts, percentages };
  if (!filters.generateReport) return analytics;

  const rawComments = await prisma.review.findMany({
    where: {
      ...buildReviewWhere(filters),
      comment: { not: null },
    },
    select: { rating: true, comment: true },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  const comments = rawComments.filter(({ comment }) => comment?.trim());

  const formatDmy = (isoString) => isoString ? isoString.split('-').reverse().join('/') : '';
  const period = [formatDmy(filters.startDate), formatDmy(filters.endDate)].join(' - ');
  const aiReport = comments.length
    ? await generateReviewReport({ period, totalReviews: total, counts, comments })
    : null;

  return {
    ...analytics,
    aiReport,
    aiReportError: comments.length > 0 && aiReport === null,
    aiReportMeta: { sampleSize: comments.length, sampleLimit: 50 },
  };
};