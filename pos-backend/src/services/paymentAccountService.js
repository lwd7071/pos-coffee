import { errorForStatus } from '../errors/AppError.js';
import prisma from '../config/prisma.js';
import { getStorageModule } from '../modules/storage/runtime.js';

export const QR_PAYMENT_TYPES = ['BANKING', 'MOMO', 'VNPAY'];
const IMMUTABLE_AFTER_USE = ['type', 'accountName', 'accountNumber', 'bankName', 'qrImageUrl'];

const parseActive = value => value === true || value === 'true';
const withUsage = account => {
  if (!account) return account;
  const { _count, ...data } = account;
  return { ...data, isUsed: (_count?.payments || 0) > 0 };
};

const publicQrAccount = account => ({
  id: account.id,
  type: account.type,
  accountName: account.accountName,
  accountNumber: account.accountNumber,
  bankName: account.bankName,
  qrImageUrl: account.qrImageUrl,
});

const normalizedAccountData = (data, existing = null) => {
  const type = data.type ?? existing?.type;
  const accountName = data.accountName ?? existing?.accountName;
  const accountNumber = data.accountNumber !== undefined ? data.accountNumber : existing?.accountNumber;
  const bankName = data.bankName !== undefined ? data.bankName : existing?.bankName;
  const qrImageUrl = data.qrImageUrl !== undefined ? data.qrImageUrl : existing?.qrImageUrl;
  const isActive = data.isActive !== undefined ? parseActive(data.isActive) : (existing?.isActive ?? true);

  if (!['CASH', ...QR_PAYMENT_TYPES].includes(type) || !accountName?.trim()) {
    throw errorForStatus(400, 'Th\u00f4ng tin t\u00e0i kho\u1ea3n nh\u1eadn ti\u1ec1n kh\u00f4ng h\u1ee3p l\u1ec7.');
  }

  if (type === 'CASH') {
    return { type, accountName: accountName.trim(), accountNumber: null, bankName: null, qrImageUrl: null, isActive };
  }
  if (!accountNumber?.trim() || !qrImageUrl) {
    throw errorForStatus(400, 'T\u00e0i kho\u1ea3n QR b\u1eaft bu\u1ed9c ph\u1ea3i c\u00f3 th\u00f4ng tin nh\u1eadn ti\u1ec1n v\u00e0 \u1ea3nh QR t\u0129nh.');
  }
  if (['MOMO', 'VNPAY'].includes(type) && !/^[0-9]{10,11}$/.test(accountNumber.trim())) {
    throw errorForStatus(400, 'S\u1ed1 \u0111i\u1ec7n tho\u1ea1i v\u00ed ph\u1ea3i g\u1ed3m 10 \u0111\u1ebfn 11 ch\u1eef s\u1ed1.');
  }
  if (type === 'BANKING' && !bankName?.trim()) {
    throw errorForStatus(400, 'T\u00ean ng\u00e2n h\u00e0ng l\u00e0 b\u1eaft bu\u1ed9c cho t\u00e0i kho\u1ea3n BANKING.');
  }

  return {
    type,
    accountName: accountName.trim(),
    accountNumber: accountNumber.trim(),
    bankName: type === 'BANKING' ? bankName.trim() : null,
    qrImageUrl,
    isActive,
  };
};

const deactivateSameType = async (tx, type, exceptId = null) => {
  if (!QR_PAYMENT_TYPES.includes(type)) return;
  await tx.paymentAccount.updateMany({
    where: {
      type,
      isActive: true,
      ...(exceptId ? { id: { not: exceptId } } : {}),
    },
    data: { isActive: false },
  });
};

export const getPaymentAccounts = async (filters = {}) => {
  const { type, isActive } = filters;
  const where = {};
  if (type) where.type = type;
  if (isActive !== undefined) where.isActive = parseActive(isActive);

  const accounts = await prisma.paymentAccount.findMany({
    where,
    include: { _count: { select: { payments: true } } },
    orderBy: { createdAt: 'desc' },
  });
  return accounts.map(withUsage);
};

export const getActivePaymentAccounts = async (type) => {
  const accounts = await prisma.paymentAccount.findMany({
    where: {
      type: type || { in: QR_PAYMENT_TYPES },
      isActive: true,
    },
    include: { _count: { select: { payments: true } } },
    orderBy: [{ type: 'asc' }, { updatedAt: 'desc' }],
  });
  return accounts.map(publicQrAccount);
};

export const createPaymentAccount = async data => {
  const normalized = normalizedAccountData(data);
  const created = await prisma.$transaction(async tx => {
    if (normalized.isActive) await deactivateSameType(tx, normalized.type);
    return tx.paymentAccount.create({ data: normalized });
  });
  return withUsage(created);
};

export const updatePaymentAccount = async (id, data) => {
  const account = await prisma.paymentAccount.findUnique({
    where: { id },
    include: { _count: { select: { payments: true } } },
  });
  if (!account) throw errorForStatus(404, 'T\u00e0i kho\u1ea3n nh\u1eadn ti\u1ec1n kh\u00f4ng t\u1ed3n t\u1ea1i.');

  const isUsed = account._count.payments > 0;
  if (isUsed && IMMUTABLE_AFTER_USE.some(field => data[field] !== undefined)) {
    throw errorForStatus(409, 'T\u00e0i kho\u1ea3n \u0111\u00e3 \u0111\u01b0\u1ee3c s\u1eed d\u1ee5ng; ch\u1ec9 c\u00f3 th\u1ec3 thay \u0111\u1ed5i tr\u1ea1ng th\u00e1i k\u00edch ho\u1ea1t.');
  }

  const normalized = isUsed
    ? { isActive: parseActive(data.isActive) }
    : normalizedAccountData(data, account);
  const oldQrImageUrl = account.qrImageUrl;

  const updated = await prisma.$transaction(async tx => {
    const finalType = normalized.type || account.type;
    const finalActive = normalized.isActive ?? account.isActive;
    if (finalActive) await deactivateSameType(tx, finalType, id);
    return tx.paymentAccount.update({ where: { id }, data: normalized });
  });

  if (!isUsed && data.qrImageUrl && oldQrImageUrl && oldQrImageUrl !== data.qrImageUrl) {
    await getStorageModule().delete(oldQrImageUrl);
  }
  return withUsage({ ...updated, _count: account._count });
};

export const deletePaymentAccount = async id => {
  const account = await prisma.paymentAccount.findUnique({
    where: { id },
    include: { _count: { select: { payments: true } } },
  });
  if (!account) throw errorForStatus(404, 'T\u00e0i kho\u1ea3n nh\u1eadn ti\u1ec1n kh\u00f4ng t\u1ed3n t\u1ea1i.');
  if (account._count.payments > 0) {
    throw errorForStatus(409, 'T\u00e0i kho\u1ea3n \u0111\u00e3 \u0111\u01b0\u1ee3c s\u1eed d\u1ee5ng v\u00e0 kh\u00f4ng th\u1ec3 x\u00f3a. H\u00e3y t\u1eaft tr\u1ea1ng th\u00e1i k\u00edch ho\u1ea1t.');
  }

  await prisma.paymentAccount.delete({ where: { id } });
  if (account.qrImageUrl) await getStorageModule().delete(account.qrImageUrl);
  return { id, message: 'X\u00f3a t\u00e0i kho\u1ea3n nh\u1eadn ti\u1ec1n th\u00e0nh c\u00f4ng.' };
};
