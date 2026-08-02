import Joi from 'joi';
import {
  dateRangeFields,
  paginationFields,
} from './commonValidation.js';

const textFilter = Joi.string().trim().max(150);

export const categoryListQuerySchema = Joi.object({
  page: Joi.number().integer().min(1),
  limit: Joi.number().integer().min(1).max(100),
  name: textFilter,
});

export const productListQuerySchema = Joi.object({
  ...paginationFields,
  name: textFilter,
  search: textFilter,
  categoryId: Joi.number().integer().positive(),
  status: Joi.string().valid('ACTIVE', 'OUT_OF_STOCK', 'DISCONTINUED'),
  minPrice: Joi.number().min(0),
  maxPrice: Joi.number().min(Joi.ref('minPrice')),
});

export const userListQuerySchema = Joi.object({
  ...paginationFields,
  name: textFilter,
  email: Joi.string().trim().email(),
  phone: Joi.string().trim().pattern(/^[0-9]{10,11}$/),
  status: Joi.string().valid('ACTIVE', 'INACTIVE'),
  search: textFilter,
});

export const orderListQuerySchema = Joi.object({
  ...paginationFields,
  status: Joi.string().valid(
    'PENDING',
    'PROCESSING',
    'COMPLETED',
    'CANCELLED'
  ),
  orderType: Joi.string().valid('IN_STORE', 'ONLINE'),
  search: textFilter,
  ...dateRangeFields,
});

export const cashSummaryQuerySchema = Joi.object({
  from: Joi.date().iso(),
  to: Joi.date().iso().min(Joi.ref('from')),
  paymentMethod: Joi.string().valid('CASH', 'BANKING', 'MOMO', 'VNPAY'),
});

export const paymentAccountListQuerySchema = Joi.object({
  type: Joi.string().valid('CASH', 'BANKING', 'MOMO', 'VNPAY'),
  isActive: Joi.boolean(),
});

export const activePaymentAccountQuerySchema = Joi.object({
  type: Joi.string().valid('BANKING', 'MOMO', 'VNPAY').optional(),
});
