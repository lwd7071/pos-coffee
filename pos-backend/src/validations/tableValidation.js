import Joi from 'joi';

export const createTableSchema = Joi.object({
    tableName: Joi.string().trim().max(50).required().messages({
        'any.required': 'Tên bàn không được để trống.',
        'string.empty': 'Tên bàn không được để trống.',
        'string.max': 'Tên bàn không được vượt quá 50 ký tự.'
    }),
    status: Joi.string().valid('AVAILABLE', 'OCCUPIED').default('AVAILABLE').messages({
        'any.only': 'Trạng thái bàn chỉ có thể là AVAILABLE hoặc OCCUPIED.'
    })
});

export const updateTableSchema = Joi.object({
    tableName: Joi.string().trim().max(50).optional().messages({
        'string.empty': 'Tên bàn không được để trống nếu cung cấp.',
        'string.max': 'Tên bàn không được vượt quá 50 ký tự.'
    }),
    status: Joi.string().valid('AVAILABLE', 'OCCUPIED').optional().messages({
        'any.only': 'Trạng thái bàn chỉ có thể là AVAILABLE hoặc OCCUPIED.'
    })
});

export const updateTableStatusSchema = Joi.object({
    status: Joi.string().valid('AVAILABLE', 'OCCUPIED').required().messages({
        'any.required': 'Trạng thái bàn không được để trống.',
        'any.only': 'Trạng thái bàn chỉ có thể là AVAILABLE hoặc OCCUPIED.'
    })
});
