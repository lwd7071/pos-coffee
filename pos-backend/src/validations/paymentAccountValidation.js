import Joi from 'joi';
import { nonEmptyUpdate } from './commonValidation.js';

export const PAYMENT_ACCOUNT_TYPES = ['CASH', 'BANKING', 'MOMO', 'VNPAY'];
export const QR_PAYMENT_ACCOUNT_TYPES = ['BANKING', 'MOMO', 'VNPAY'];

const accountNumber = Joi.string().trim().max(100);
const walletPhone = Joi.string().trim().pattern(/^[0-9]{10,11}$/);

export const createPaymentAccountSchema = Joi.object({
  type: Joi.string().valid(...PAYMENT_ACCOUNT_TYPES).required(),
  accountName: Joi.string().trim().max(100).required(),
  accountNumber: Joi.when('type', {
    switch: [
      { is: 'BANKING', then: accountNumber.required() },
      { is: Joi.valid('MOMO', 'VNPAY'), then: walletPhone.required() },
    ],
    otherwise: Joi.valid(null).optional(),
  }),
  bankName: Joi.when('type', {
    is: 'BANKING',
    then: Joi.string().trim().max(100).required(),
    otherwise: Joi.valid(null, '').optional(),
  }),
  isActive: Joi.boolean().optional(),
});

export const updatePaymentAccountSchema = nonEmptyUpdate(Joi.object({
  type: Joi.string().valid(...PAYMENT_ACCOUNT_TYPES).optional(),
  accountName: Joi.string().trim().max(100).optional(),
  accountNumber: Joi.alternatives().try(accountNumber, Joi.valid(null, '')).optional(),
  bankName: Joi.alternatives().try(Joi.string().trim().max(100), Joi.valid(null, '')).optional(),
  isActive: Joi.boolean().optional(),
}));
