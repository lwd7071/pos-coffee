import Joi from 'joi';
import { nonEmptyUpdate } from './commonValidation.js';

export const createAddressSchema = Joi.object({
    receiverName: Joi.string().trim().max(100).required().messages({
        'any.required': 'Tên người nhận không được để trống.',
        'string.empty': 'Tên người nhận không được để trống.',
        'string.max': 'Tên người nhận không được vượt quá 100 ký tự.'
    }),
    receiverPhone: Joi.string().trim().max(20).required().messages({
        'any.required': 'Số điện thoại người nhận không được để trống.',
        'string.empty': 'Số điện thoại người nhận không được để trống.',
        'string.max': 'Số điện thoại người nhận không được vượt quá 20 ký tự.'
    }),
    province: Joi.string().trim().max(100).required().messages({
        'any.required': 'Tỉnh/Thành phố không được để trống.',
        'string.empty': 'Tỉnh/Thành phố không được để trống.',
        'string.max': 'Tỉnh/Thành phố không được vượt quá 100 ký tự.'
    }),
    district: Joi.string().trim().max(100).required().messages({
        'any.required': 'Quận/Huyện không được để trống.',
        'string.empty': 'Quận/Huyện không được để trống.',
        'string.max': 'Quận/Huyện không được vượt quá 100 ký tự.'
    }),
    ward: Joi.string().trim().max(100).required().messages({
        'any.required': 'Phường/Xã không được để trống.',
        'string.empty': 'Phường/Xã không được để trống.',
        'string.max': 'Phường/Xã không được vượt quá 100 ký tự.'
    }),
    addressDetail: Joi.string().trim().max(255).required().messages({
        'any.required': 'Địa chỉ chi tiết không được để trống.',
        'string.empty': 'Địa chỉ chi tiết không được để trống.',
        'string.max': 'Địa chỉ chi tiết không được vượt quá 255 ký tự.'
    }),
    isDefault: Joi.boolean().default(false)
});

export const updateAddressSchema = nonEmptyUpdate(Joi.object({
    receiverName: Joi.string().trim().max(100).optional().messages({
        'string.empty': 'Tên người nhận không được để trống nếu cung cấp.',
        'string.max': 'Tên người nhận không được vượt quá 100 ký tự.'
    }),
    receiverPhone: Joi.string().trim().max(20).optional().messages({
        'string.empty': 'Số điện thoại người nhận không được để trống nếu cung cấp.',
        'string.max': 'Số điện thoại người nhận không được vượt quá 20 ký tự.'
    }),
    province: Joi.string().trim().max(100).optional().messages({
        'string.empty': 'Tỉnh/Thành phố không được để trống nếu cung cấp.',
        'string.max': 'Tỉnh/Thành phố không được vượt quá 100 ký tự.'
    }),
    district: Joi.string().trim().max(100).optional().messages({
        'string.empty': 'Quận/Huyện không được để trống nếu cung cấp.',
        'string.max': 'Quận/Huyện không được vượt quá 100 ký tự.'
    }),
    ward: Joi.string().trim().max(100).optional().messages({
        'string.empty': 'Phường/Xã không được để trống nếu cung cấp.',
        'string.max': 'Phường/Xã không được vượt quá 100 ký tự.'
    }),
    addressDetail: Joi.string().trim().max(255).optional().messages({
        'string.empty': 'Địa chỉ chi tiết không được để trống nếu cung cấp.',
        'string.max': 'Địa chỉ chi tiết không được vượt quá 255 ký tự.'
    }),
    isDefault: Joi.boolean().optional()
}));
