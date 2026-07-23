import prisma from '../config/prisma.js';
import { deleteFromSupabase } from '../middlewares/uploadMiddleware.js';

export const getPaymentAccounts = async (filters = {}) => {
  const { type, isActive } = filters;
  const where = {};
  if (type) where.type = type;
  if (isActive !== undefined) where.isActive = isActive === 'true' || isActive === true;

  return prisma.paymentAccount.findMany({
    where,
    orderBy: { createdAt: 'desc' }
  });
};

export const getActivePaymentAccount = async (type) => {
  if (!type) {
    throw { status: 400, message: 'Loại phương thức (type) là bắt buộc.' };
  }

  const account = await prisma.paymentAccount.findFirst({
    where: {
      type,
      isActive: true
    },
    orderBy: { updatedAt: 'desc' }
  });

  return account;
};

export const createPaymentAccount = async (data) => {
  const { type, accountName, accountNumber, bankName, qrImageUrl, isActive } = data;

  const newAccount = await prisma.paymentAccount.create({
    data: {
      type,
      accountName,
      accountNumber: type === 'CASH' ? null : (accountNumber || null),
      bankName: type === 'BANKING' ? bankName : null,
      qrImageUrl: type === 'CASH' ? null : (qrImageUrl || null),
      isActive: isActive !== undefined ? (isActive === 'true' || isActive === true) : true
    }
  });

  return newAccount;
};

export const updatePaymentAccount = async (id, data) => {
  const account = await prisma.paymentAccount.findUnique({
    where: { id }
  });

  if (!account) {
    if (data.qrImageUrl) {
      await deleteFromSupabase(data.qrImageUrl);
    }
    throw { status: 404, message: 'Tài khoản nhận tiền không tồn tại.' };
  }

  const oldQrImageUrl = account.qrImageUrl;

  const updatedAccount = await prisma.paymentAccount.update({
    where: { id },
    data: {
      ...(data.type && { type: data.type }),
      ...(data.accountName && { accountName: data.accountName }),
      ...(data.accountNumber !== undefined && { accountNumber: data.accountNumber }),
      ...(data.bankName !== undefined && { bankName: data.bankName }),
      ...(data.qrImageUrl !== undefined && { qrImageUrl: data.qrImageUrl }),
      ...(data.isActive !== undefined && { isActive: data.isActive === 'true' || data.isActive === true })
    }
  });

  // Clean up old QR image on Supabase if replacement uploaded
  if (data.qrImageUrl && oldQrImageUrl && oldQrImageUrl !== data.qrImageUrl) {
    await deleteFromSupabase(oldQrImageUrl);
  }

  return updatedAccount;
};

export const deletePaymentAccount = async (id) => {
  const account = await prisma.paymentAccount.findUnique({
    where: { id }
  });

  if (!account) {
    throw { status: 404, message: 'Tài khoản nhận tiền không tồn tại.' };
  }

  if (account.qrImageUrl) {
    await deleteFromSupabase(account.qrImageUrl);
  }

  await prisma.paymentAccount.delete({
    where: { id }
  });

  return { id, message: 'Xóa tài khoản nhận tiền thành công.' };
};
