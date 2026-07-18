import Joi from 'joi';

export const createCategorySchema = Joi.object({
    name: Joi.string().trim().max(100).required().messages({
        'any.required': 'Tên danh mục không được để trống.',
        'string.empty': 'Tên danh mục không được để trống.',
        'string.max': 'Tên danh mục không được vượt quá 100 ký tự.'
    }),
    description: Joi.string().trim().optional()
});

export const updateCategorySchema = Joi.object({
    name: Joi.string().trim().max(100).optional().messages({
        'string.empty': 'Tên danh mục không được để trống nếu cung cấp.',
        'string.max': 'Tên danh mục không được vượt quá 100 ký tự.'
    }),
    description: Joi.string().trim().optional()
});
