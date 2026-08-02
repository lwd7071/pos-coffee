import Joi from 'joi';
import { nonEmptyUpdate } from './commonValidation.js';

export const createTableSchema = Joi.object({
    tableName: Joi.string().trim().max(50).required().messages({
        'any.required': 'Tên bàn không được để trống.',
        'string.empty': 'Tên bàn không được để trống.',
        'string.max': 'Tên bàn không được vượt quá 50 ký tự.'
    }),
    zone: Joi.string().trim().max(50).allow('', null).optional().messages({
        'string.max': 'Tên khu vực không được vượt quá 50 ký tự.'
    }),
    capacity: Joi.number().integer().min(1).default(4).messages({
        'number.min': 'Số chỗ ngồi phải lớn hơn hoặc bằng 1.'
    }),
    status: Joi.string().valid('AVAILABLE', 'OCCUPIED', 'RESERVED').default('AVAILABLE').messages({
        'any.only': 'Trạng thái bàn chỉ có thể là AVAILABLE, OCCUPIED hoặc RESERVED.'
    })
});

export const updateTableSchema = nonEmptyUpdate(Joi.object({
    tableName: Joi.string().trim().max(50).optional().messages({
        'string.empty': 'Tên bàn không được để trống nếu cung cấp.',
        'string.max': 'Tên bàn không được vượt quá 50 ký tự.'
    }),
    zone: Joi.string().trim().max(50).allow('', null).optional().messages({
        'string.max': 'Tên khu vực không được vượt quá 50 ký tự.'
    }),
    capacity: Joi.number().integer().min(1).optional().messages({
        'number.min': 'Số chỗ ngồi phải lớn hơn hoặc bằng 1.'
    }),
    status: Joi.string().valid('AVAILABLE', 'OCCUPIED', 'RESERVED').optional().messages({
        'any.only': 'Trạng thái bàn chỉ có thể là AVAILABLE, OCCUPIED hoặc RESERVED.'
    })
}));

export const updateTableStatusSchema = Joi.object({
    status: Joi.string().valid('AVAILABLE', 'OCCUPIED', 'RESERVED').required().messages({
        'any.required': 'Trạng thái bàn không được để trống.',
        'any.only': 'Trạng thái bàn chỉ có thể là AVAILABLE, OCCUPIED hoặc RESERVED.'
    })
});
