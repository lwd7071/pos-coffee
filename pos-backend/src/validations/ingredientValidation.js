import Joi from 'joi';
import { nonEmptyUpdate } from './commonValidation.js';

export const createIngredientSchema = Joi.object({
    name: Joi.string().trim().max(100).required().messages({
        'any.required': 'Tên nguyên liệu không được để trống.',
        'string.empty': 'Tên nguyên liệu không được để trống.',
        'string.max': 'Tên nguyên liệu không được vượt quá 100 ký tự.'
    }),
    unit: Joi.string().trim().max(20).required().messages({
        'any.required': 'Đơn vị tính không được để trống.',
        'string.empty': 'Đơn vị tính không được để trống.',
        'string.max': 'Đơn vị tính không được vượt quá 20 ký tự.'
    }),
    minStock: Joi.number().min(0).default(0).messages({
        'number.min': 'Hạn mức cảnh báo tồn kho tối thiểu phải lớn hơn hoặc bằng 0.'
    }),
    costPerUnit: Joi.number().min(0).allow(null).optional().messages({
        'number.min': 'Giá vốn của nguyên liệu phải lớn hơn hoặc bằng 0.'
    })
});

export const updateIngredientSchema = nonEmptyUpdate(Joi.object({
    name: Joi.string().trim().max(100).optional().messages({
        'string.empty': 'Tên nguyên liệu không được để trống nếu cung cấp.',
        'string.max': 'Tên nguyên liệu không được vượt quá 100 ký tự.'
    }),
    unit: Joi.string().trim().max(20).optional().messages({
        'string.empty': 'Đơn vị tính không được để trống nếu cung cấp.',
        'string.max': 'Đơn vị tính không được vượt quá 20 ký tự.'
    }),
    minStock: Joi.number().min(0).optional().messages({
        'number.min': 'Hạn mức cảnh báo tồn kho tối thiểu phải lớn hơn hoặc bằng 0.'
    }),
    costPerUnit: Joi.number().min(0).allow(null).optional().messages({
        'number.min': 'Giá vốn của nguyên liệu phải lớn hơn hoặc bằng 0.'
    })
}));
