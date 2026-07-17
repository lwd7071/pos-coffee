import prisma from '../config/prisma.js';
import * as momoService from '../services/momoService.js';
import * as paymentService from '../services/paymentService.js';
import { successResponse, errorResponse } from '../utils/response.js';

export const createOnlinePayment = async (req, res, next) => {
  try {
    const { orderId } = req.body;

    // Fetch order to validate it's pending
    const order = await prisma.order.findUnique({
      where: { id: parseInt(orderId) }
    });

    if (!order) {
      return errorResponse(res, 'Order not found', 404);
    }

    if (order.status !== 'PENDING') {
      return errorResponse(res, 'Order is not in PENDING state', 400);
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

    return successResponse(res, { payUrl }, 'AIO Payment created successfully');
  } catch (error) {
    next(error);
  }
};

export const ipnCallback = async (req, res, next) => {
  try {
    const payload = req.body;
    
    // Process IPN (idempotent)
    await paymentService.handleMoMoIPN(payload);

    // MoMo expects 204 No Content for successful receipt of IPN
    return res.status(204).send();
  } catch (error) {
    // If an unexpected error occurs, log it and return 400 so MoMo might retry, 
    // or return 204 if we want them to stop retrying. Usually 400 is safer if it's a transient DB error.
    console.error('IPN Error:', error);
    return res.status(400).json({ message: 'Error processing IPN' });
  }
};

export const quickPay = async (req, res, next) => {
  try {
    const { orderId, paymentCode } = req.body;

    const order = await prisma.order.findUnique({
      where: { id: parseInt(orderId) }
    });

    if (!order) return errorResponse(res, 'Order not found', 404);
    if (order.status !== 'PENDING') return errorResponse(res, 'Order is not in PENDING state', 400);

    const payment = await prisma.payment.create({
      data: {
        orderId: order.id,
        method: 'MOMO',
        amount: order.total,
        status: 'PENDING'
      }
    });

    const result = await momoService.processQuickPay(order, payment, paymentCode);
    return successResponse(res, result, 'QuickPay processed successfully');
  } catch (error) {
    next(error);
  }
};
