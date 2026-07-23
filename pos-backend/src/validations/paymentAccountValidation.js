import Joi from 'joi';

export const createPaymentAccountSchema = Joi.object({
  type: Joi.string().valid('CASH', 'MOMO', 'BANKING').required().messages({
    'any.required': 'Loại phương thức thanh toán là bắt buộc.',
    'any.only': 'Loại phương thức phải là CASH, MOMO hoặc BANKING.'
  }),
  accountName: Joi.string().trim().max(100).required().messages({
    'any.required': 'Tên chủ tài khoản hoặc tên mô tả là bắt buộc.',
    'string.empty': 'Tên chủ tài khoản không được để trống.',
    'string.max': 'Tên chủ tài khoản không vượt quá 100 ký tự.'
  }),
  accountNumber: Joi.when('type', {
    is: Joi.valid('MOMO', 'BANKING'),
    then: Joi.string().trim().max(100).required().messages({
      'any.required': 'Số tài khoản / Số điện thoại là bắt buộc cho Ví MoMo và Ngân hàng.',
      'string.empty': 'Số tài khoản không được để trống.'
    }),
    otherwise: Joi.string().trim().max(100).allow('', null).optional()
  }),
  bankName: Joi.when('type', {
    is: 'BANKING',
    then: Joi.string().trim().max(100).required().messages({
      'any.required': 'Tên ngân hàng là bắt buộc đối với chuyển khoản Ngân hàng.',
      'string.empty': 'Tên ngân hàng không được để trống.'
    }),
    otherwise: Joi.string().trim().max(100).allow('', null).optional()
  }),
  isActive: Joi.boolean().optional()
});

export const updatePaymentAccountSchema = Joi.object({
  type: Joi.string().valid('CASH', 'MOMO', 'BANKING').optional(),
  accountName: Joi.string().trim().max(100).optional(),
  accountNumber: Joi.string().trim().max(100).allow('', null).optional(),
  bankName: Joi.string().trim().max(100).allow('', null).optional(),
  isActive: Joi.boolean().optional()
});
