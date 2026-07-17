import crypto from 'crypto';
import prisma from '../config/prisma.js';

export const createAioPayment = async (order, payment) => {
  const partnerCode = process.env.MOMO_PARTNER_CODE;
  const accessKey = process.env.MOMO_ACCESS_KEY;
  const secretKey = process.env.MOMO_SECRET_KEY;
  const apiUrl = process.env.MOMO_API_URL;
  const redirectUrl = process.env.MOMO_REDIRECT_URL;
  const ipnUrl = process.env.MOMO_IPN_URL;

  const amount = payment.amount.toString();
  const timestamp = Date.now();
  const momoOrderId = `${order.orderCode}-${payment.id}-${timestamp}`;
  const requestId = `${momoOrderId}-req`;
  const orderInfo = `Thanh toan don hang ${order.orderCode}`;
  const requestType = 'captureWallet';
  const extraData = '';

  const rawSignature = `accessKey=${accessKey}&amount=${amount}&extraData=${extraData}&ipnUrl=${ipnUrl}&orderId=${momoOrderId}&orderInfo=${orderInfo}&partnerCode=${partnerCode}&redirectUrl=${redirectUrl}&requestId=${requestId}&requestType=${requestType}`;
  
  const signature = crypto.createHmac('sha256', secretKey)
    .update(rawSignature)
    .digest('hex');

  const requestBody = {
    partnerCode,
    partnerName: "POS Coffee",
    storeId: "POSStore1",
    requestId,
    amount,
    orderId: momoOrderId,
    orderInfo,
    redirectUrl,
    ipnUrl,
    lang: 'vi',
    requestType,
    autoCapture: true,
    extraData,
    signature
  };

  let responseBody;
  let resultCode = null;
  let errorMessage = null;

  try {
    const response = await fetch(`${apiUrl}/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(requestBody)
    });

    responseBody = await response.json();
    resultCode = responseBody.resultCode;
  } catch (error) {
    errorMessage = error.message;
    responseBody = { error: errorMessage };
  }

  // Log outbound request
  await prisma.paymentTransaction.create({
    data: {
      paymentId: payment.id,
      momoOrderId,
      requestId,
      amount: payment.amount,
      requestType,
      direction: 'OUTBOUND',
      endpoint: '/create',
      resultCode,
      message: responseBody.message,
      errorMessage,
      rawPayload: responseBody
    }
  });

  if (errorMessage || resultCode !== 0) {
    throw new Error(errorMessage || responseBody.message || 'Error creating MoMo payment');
  }

  return responseBody.payUrl;
};

export const processQuickPay = async (order, payment, paymentCode) => {
  const partnerCode = process.env.MOMO_PARTNER_CODE;
  const accessKey = process.env.MOMO_ACCESS_KEY;
  const secretKey = process.env.MOMO_SECRET_KEY;
  const apiUrl = process.env.MOMO_API_URL;
  const redirectUrl = process.env.MOMO_REDIRECT_URL;
  const ipnUrl = process.env.MOMO_IPN_URL;

  const amount = payment.amount.toString();
  const timestamp = Date.now();
  const momoOrderId = `${order.orderCode}-${payment.id}-${timestamp}`;
  const requestId = `${momoOrderId}-req`;
  const orderInfo = `Thanh toan don hang ${order.orderCode}`;
  const requestType = 'payWithMethod';
  const extraData = '';

  const rawSignature = `accessKey=${accessKey}&amount=${amount}&extraData=${extraData}&ipnUrl=${ipnUrl}&orderId=${momoOrderId}&orderInfo=${orderInfo}&partnerCode=${partnerCode}&paymentCode=${paymentCode}&redirectUrl=${redirectUrl}&requestId=${requestId}&requestType=${requestType}`;
  
  const signature = crypto.createHmac('sha256', secretKey)
    .update(rawSignature)
    .digest('hex');

  const requestBody = {
    partnerCode,
    partnerName: "POS Coffee",
    storeId: "POSStore1",
    requestId,
    amount,
    orderId: momoOrderId,
    orderInfo,
    redirectUrl,
    ipnUrl,
    lang: 'vi',
    requestType,
    autoCapture: true,
    extraData,
    paymentCode,
    signature
  };

  let responseBody;
  let resultCode = null;
  let errorMessage = null;

  try {
    const response = await fetch(`${apiUrl}/pay`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody)
    });

    responseBody = await response.json();
    resultCode = responseBody.resultCode;
  } catch (error) {
    errorMessage = error.message;
    responseBody = { error: errorMessage };
  }

  // Log outbound request
  const tx = await prisma.paymentTransaction.create({
    data: {
      paymentId: payment.id,
      momoOrderId,
      requestId,
      amount: payment.amount,
      requestType,
      direction: 'OUTBOUND',
      endpoint: '/pay',
      resultCode,
      message: responseBody.message,
      errorMessage,
      rawPayload: responseBody
    }
  });

  if (errorMessage || resultCode !== 0) {
    throw new Error(errorMessage || responseBody.message || 'Error processing QuickPay');
  }

  // If success, complete business logic synchronously
  const paymentService = await import('./paymentService.js');
  await paymentService.completeMoMoPayment(momoOrderId, responseBody, tx);

  return responseBody;
};
