import prisma from '../config/prisma.js';
import { ConflictError, ForbiddenError, NotFoundError } from '../errors/AppError.js';

const reviewSelect = {
  id: true,
  orderId: true,
  customerId: true,
  rating: true,
  comment: true,
  createdAt: true,
};

export const createReview = async (orderId, customerId, input) => {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true, customerId: true, status: true },
  });

  if (!order) {
    throw new NotFoundError('Không tìm thấy đơn hàng.');
  }
  if (order.customerId !== customerId) {
    throw new ForbiddenError('Bạn chỉ có thể đánh giá đơn hàng của chính mình.');
  }
  if (order.status !== 'COMPLETED') {
    throw new ConflictError('Chỉ có thể đánh giá đơn hàng đã hoàn thành.');
  }

  try {
    return await prisma.review.create({
      data: {
        orderId,
        customerId,
        rating: input.rating,
        comment: input.comment,
      },
      select: reviewSelect,
    });
  } catch (error) {
    if (error?.code === 'P2002') {
      throw new ConflictError('Đơn hàng này đã được đánh giá trước đó.');
    }
    throw error;
  }
};