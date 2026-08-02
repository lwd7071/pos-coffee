import Joi from 'joi';
import { nonEmptyUpdate } from './commonValidation.js';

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
    }),
    ingredients: Joi.array().items(
        Joi.object({
            ingredientId: Joi.number().integer().positive().required().messages({
                'any.required': 'ID nguyên liệu là bắt buộc.',
                'number.base': 'ID nguyên liệu phải là số.'
            }),
            quantityUsed: Joi.number().positive().required().messages({
                'any.required': 'Định lượng sử dụng là bắt buộc.',
                'number.positive': 'Định lượng sử dụng phải lớn hơn 0.'
            })
        })
    ).unique('ingredientId').optional().messages({
        'array.unique': 'Không được truyền trùng nguyên liệu trong cùng một sản phẩm.'
    })
});

export const updateProductSchema = nonEmptyUpdate(Joi.object({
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
    }),
    ingredients: Joi.array().items(
        Joi.object({
            ingredientId: Joi.number().integer().positive().required().messages({
                'any.required': 'ID nguyên liệu là bắt buộc.',
                'number.base': 'ID nguyên liệu phải là số.'
            }),
            quantityUsed: Joi.number().positive().required().messages({
                'any.required': 'Định lượng sử dụng là bắt buộc.',
                'number.positive': 'Định lượng sử dụng phải lớn hơn 0.'
            })
        })
    ).unique('ingredientId').optional().messages({
        'array.unique': 'Không được truyền trùng nguyên liệu trong cùng một sản phẩm.'
    })
}));
export const updateProductRecipeSchema = Joi.object({
    ingredients: updateProductSchema.extract('ingredients').required(),
});