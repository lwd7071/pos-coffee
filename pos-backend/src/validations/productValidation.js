import Joi from 'joi';

export const createProductSchema = Joi.object({
    name: Joi.string().trim().max(150).required().messages({
        'any.required': 'Tên sản phẩm không được để trống.',
        'string.empty': 'Tên sản phẩm không được để trống.',
        'string.max': 'Tên sản phẩm không được vượt quá 150 ký tự.'
    }),
    categoryId: Joi.number().integer().positive().required().messages({
        'any.required': 'Danh mục sản phẩm là bắt buộc.',
        'number.base': 'ID danh mục phải là số.'
    }),
    price: Joi.number().positive().required().messages({
        'any.required': 'Giá sản phẩm không được để trống.',
        'number.base': 'Giá sản phẩm phải là số.',
        'number.positive': 'Giá sản phẩm phải lớn hơn 0.'
    }),
    description: Joi.string().trim().optional(),
    status: Joi.string().valid('ACTIVE', 'OUT_OF_STOCK', 'DISCONTINUED').optional().messages({
        'any.only': 'Trạng thái không hợp lệ.'
    })
});

export const updateProductSchema = Joi.object({
    name: Joi.string().trim().max(150).optional().messages({
        'string.empty': 'Tên sản phẩm không được để trống nếu cung cấp.',
        'string.max': 'Tên sản phẩm không được vượt quá 150 ký tự.'
    }),
    categoryId: Joi.number().integer().positive().optional().messages({
        'number.base': 'ID danh mục phải là số.'
    }),
    price: Joi.number().positive().optional().messages({
        'number.base': 'Giá sản phẩm phải là số.',
        'number.positive': 'Giá sản phẩm phải lớn hơn 0.'
    }),
    description: Joi.string().trim().optional(),
    status: Joi.string().valid('ACTIVE', 'OUT_OF_STOCK', 'DISCONTINUED').optional().messages({
        'any.only': 'Trạng thái không hợp lệ.'
    })
});
