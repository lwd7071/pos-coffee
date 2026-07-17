import prisma from '../config/prisma.js';
import * as momoService from '../services/momoService.js';
import { sendSuccess, sendError } from '../utils/response.js';

export const createOnlinePayment = async (req, res, next) => {
  try {
    const { orderId } = req.body;

    // Fetch order to validate it's pending
    const order = await prisma.order.findUnique({
      where: { id: parseInt(orderId) }
    });

    if (!order) {
      return sendError(res, 'Order not found', 404);
    }

    if (order.status !== 'PENDING') {
      return sendError(res, 'Order is not in PENDING state', 400);
    }

    // Create a pending payment record
    const payment = await prisma.payment.create({
      data: {
        orderId: order.id,
        method: 'MOMO',
        amount: order.total,
        status: 'PENDING'
      }
    });

    // Request MoMo payment link
    const payUrl = await momoService.createAioPayment(order, payment);

    return sendSuccess(res, 'AIO Payment created successfully', { payUrl });
  } catch (error) {
    next(error);
  }
};
