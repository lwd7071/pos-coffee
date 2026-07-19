import crypto from 'crypto';
import prisma from '../config/prisma.js';
import { getIO } from '../config/socket.js';
import { checkAndEmitStockAlerts } from './orderService.js';

export const verifyIpnSignature = (payload) => {
  const secretKey = process.env.MOMO_SECRET_KEY;
  const accessKey = process.env.MOMO_ACCESS_KEY;
  
  const { amount, extraData, message, orderId, orderInfo, orderType, partnerCode, payType, requestId, responseTime, resultCode, transId, signature } = payload;
  
  const rawSignature = `accessKey=${accessKey}&amount=${amount}&extraData=${extraData}&message=${message}&orderId=${orderId}&orderInfo=${orderInfo}&orderType=${orderType}&partnerCode=${partnerCode}&payType=${payType}&requestId=${requestId}&responseTime=${responseTime}&resultCode=${resultCode}&transId=${transId}`;
  
  const expectedSignature = crypto.createHmac('sha256', secretKey)
    .update(rawSignature)
    .digest('hex');
    
  return expectedSignature === signature;
};

export const completeMoMoPayment = async (orderId, payload, tx) => {
  // Atomic transaction for successful payment
  const completedOrder = await prisma.$transaction(async (txClient) => {
    // 1. Update Payment
    const payment = await txClient.payment.findUnique({ where: { id: tx.paymentId } });
    if (!payment || payment.status === 'COMPLETED') return null;

    await txClient.payment.update({
      where: { id: payment.id },
      data: { status: 'COMPLETED', paidAt: new Date(), transactionCode: payload.transId?.toString() }
    });

    // 2. Update Order
    const order = await txClient.order.findUnique({
      where: { id: payment.orderId },
      include: { orderItems: true }
    });

    await txClient.order.update({
      where: { id: order.id },
      data: { status: 'COMPLETED' }
    });

    // 3. Order Status History
    await txClient.orderStatusHistory.create({
      data: {
        orderId: order.id,
        oldStatus: order.status,
        newStatus: 'COMPLETED'
      }
    });

    // 4. Create CashTransaction (Income)
    await txClient.cashTransaction.create({
      data: {
        type: 'INCOME',
        referenceType: 'ORDER',
        paymentMethod: 'MOMO',
        amount: payment.amount,
        description: `MoMo Payment for Order ${order.orderCode}`,
        orderId: order.id
      }
    });

    // 5. Deduct stock for all order items
    if (order.orderItems) {
      for (const item of order.orderItems) {
        const productIngredients = await txClient.productIngredient.findMany({
          where: { productId: item.productId }
        });
        
        for (const pi of productIngredients) {
          await txClient.ingredient.update({
            where: { id: pi.ingredientId },
            data: { currentStock: { decrement: Number(pi.quantityUsed) * item.quantity } }
          });
        }
      }
    }

    // 6. Release table if IN_STORE
    if (order.tableId) {
      await txClient.table.update({
        where: { id: order.tableId },
        data: { status: 'AVAILABLE' }
      });
    }

    // 7. Update transaction log as processed
    await txClient.paymentTransaction.update({
      where: { id: tx.id },
      data: { processedAt: new Date(), resultCode: 0, transId: payload.transId?.toString() }
    });

    return { ...order, status: 'COMPLETED' };
  });

  if (completedOrder) {
    // Phát socket realtime báo cập nhật trạng thái đơn
    try {
      const io = getIO();
      io.emit('order:statusUpdated', completedOrder);

      // Phát thêm trạng thái bàn nếu bàn được giải phóng về AVAILABLE
      if (completedOrder.tableId) {
        const updatedTable = await prisma.table.findUnique({ where: { id: completedOrder.tableId } });
        if (updatedTable) {
          io.emit('table:statusUpdated', updatedTable);
        }
      }

      // Kiểm tra và phát cảnh báo tồn kho thấp
      await checkAndEmitStockAlerts(completedOrder.orderItems || []);
    } catch (e) {
      // Socket errors must not crash or rollback the core business transaction
    }
  }
};

export const handleMoMoIPN = async (payload) => {
  const { orderId, resultCode, signature } = payload; // orderId in MoMo IPN is our momoOrderId

  const isValidSignature = verifyIpnSignature(payload);

  if (!isValidSignature) {
    // Log invalid IPN attempt
    await prisma.paymentTransaction.create({
      data: {
        momoOrderId: orderId,
        requestId: payload.requestId,
        transId: payload.transId?.toString(),
        amount: payload.amount,
        payType: payload.payType,
        requestType: 'ipn',
        direction: 'INBOUND',
        endpoint: '/ipn',
        resultCode: payload.resultCode,
        message: payload.message,
        signature,
        signatureValid: false,
        errorMessage: 'Invalid IPN signature',
        rawPayload: payload
      }
    });
    return; // Do not mutate state
  }

  // Idempotency check: see if we already logged this successfully
  let tx = await prisma.paymentTransaction.findUnique({
    where: { momoOrderId: orderId }
  });

  if (!tx) {
    // This could happen if IPN arrives but we don't have the outbound log for some reason.
    // Create an inbound log.
    tx = await prisma.paymentTransaction.create({
      data: {
        momoOrderId: orderId,
        requestId: payload.requestId,
        transId: payload.transId?.toString(),
        amount: payload.amount,
        payType: payload.payType,
        requestType: 'ipn',
        direction: 'INBOUND',
        endpoint: '/ipn',
        resultCode: payload.resultCode,
        message: payload.message,
        signature,
        signatureValid: true,
        rawPayload: payload
      }
    });
  } else {
    // If already processed, return idempotently
    if (tx.processedAt) {
      return; 
    }
  }

  if (resultCode === 0) {
    await completeMoMoPayment(orderId, payload, tx);
  }
};
