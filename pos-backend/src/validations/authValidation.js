import Joi from 'joi';

export const registerSchema = Joi.object({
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
    })
});

export const loginSchema = Joi.object({
    email: Joi.string().trim().email().required().messages({
        'any.required': 'Email không được để trống.',
        'string.empty': 'Email không được để trống.',
        'string.email': 'Email không đúng định dạng.'
    }),
    password: Joi.string().trim().required().messages({
        'any.required': 'Mật khẩu không được để trống.',
        'string.empty': 'Mật khẩu không được để trống.'
    })
});

export const refreshTokenSchema = Joi.object({
    refreshToken: Joi.string().trim().required().messages({
        'any.required': 'Refresh Token không được để trống.',
        'string.empty': 'Refresh Token không được để trống.'
    })
});
