import Joi from 'joi';
import { nonEmptyUpdate } from './commonValidation.js';

export const createUserSchema = Joi.object({
    name: Joi.string().trim().required().messages({
        'any.required': 'Tên không được để trống.',
        'string.empty': 'Tên không được để trống.'
    }),
    email: Joi.string().trim().email().required().messages({
        'any.required': 'Email không được để trống.',
        'string.empty': 'Email không được để trống.',
        'string.email': 'Email không đúng định dạng.'
    }),
    password: Joi.string().trim().min(6).required().messages({
        'any.required': 'Mật khẩu không được để trống.',
        'string.empty': 'Mật khẩu không được để trống.',
        'string.min': 'Mật khẩu phải có ít nhất 6 ký tự.'
    }),
    phone: Joi.string().trim().pattern(/^[0-9]{10,11}$/).optional().messages({
        'string.pattern.base': 'Số điện thoại phải từ 10-11 số.'
    }),
    roleIds: Joi.array().items(Joi.number().integer().positive()).optional().messages({
        'array.base': 'roleIds phải là một mảng.'
    })
});

export const updateUserSchema = nonEmptyUpdate(Joi.object({
    name: Joi.string().trim().optional(),
    email: Joi.string().trim().email().optional().messages({
        'string.email': 'Email không đúng định dạng.'
    }),
    password: Joi.string().trim().min(6).optional().messages({
        'string.min': 'Mật khẩu phải có ít nhất 6 ký tự.'
    }),
    phone: Joi.string().trim().pattern(/^[0-9]{10,11}$/).optional().messages({
        'string.pattern.base': 'Số điện thoại phải từ 10-11 số.'
    }),
    status: Joi.string().valid('ACTIVE', 'INACTIVE').optional().messages({
        'any.only': 'Trạng thái chỉ có thể là ACTIVE hoặc INACTIVE.'
    })
}));

export const assignRolesSchema = Joi.object({
    roleIds: Joi.array().items(Joi.number().integer().positive()).required().messages({
        'any.required': 'Mảng roleIds là bắt buộc.',
        'array.base': 'roleIds phải là một mảng.'
    })
});
