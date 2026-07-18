import Joi from 'joi';

export const createStockImportSchema = Joi.object({
    ingredientId: Joi.number().integer().positive().required().messages({
        'any.required': 'Mã nguyên liệu không được để trống.',
        'number.base': 'Mã nguyên liệu phải là số nguyên.'
    }),
    quantity: Joi.number().positive().required().messages({
        'any.required': 'Số lượng nhập không được để trống.',
        'number.positive': 'Số lượng nhập kho phải là số dương lớn hơn 0.'
    }),
    costPerUnit: Joi.number().positive().required().messages({
        'any.required': 'Đơn giá nhập không được để trống.',
        'number.positive': 'Đơn giá nhập kho phải là số dương lớn hơn 0.'
    }),
    supplier: Joi.string().trim().max(150).allow('', null).optional().messages({
        'string.max': 'Tên nhà cung cấp không được vượt quá 150 ký tự.'
    })
});

export const createStockAdjustmentSchema = Joi.object({
    ingredientId: Joi.number().integer().positive().required().messages({
        'any.required': 'Mã nguyên liệu không được để trống.',
        'number.base': 'Mã nguyên liệu phải là số nguyên.'
    }),
    delta: Joi.number().invalid(0).required().messages({
        'any.required': 'Số lượng điều chỉnh (delta) không được để trống.',
        'any.invalid': 'Số lượng điều chỉnh phải khác 0.'
    }),
    reason: Joi.string().trim().min(10).required().messages({
        'any.required': 'Lý do điều chỉnh không được để trống.',
        'string.empty': 'Lý do điều chỉnh không được để trống.',
        'string.min': 'Lý do điều chỉnh phải chứa ít nhất 10 ký tự để giải trình rõ ràng.'
    })
});
