import Joi from 'joi';
import { nonEmptyUpdate } from './commonValidation.js';

export const createCouponSchema = Joi.object({
    code: Joi.string().trim().max(50).uppercase().required().messages({
        'any.required': 'Mã coupon không được để trống.',
        'string.empty': 'Mã coupon không được để trống.',
        'string.max': 'Mã coupon không được vượt quá 50 ký tự.'
    }),
    discountType: Joi.string().valid('PERCENTAGE', 'FIXED').required().messages({
        'any.required': 'Loại giảm giá không được để trống.',
        'any.only': 'Loại giảm giá chỉ có thể là PERCENTAGE hoặc FIXED.'
    }),
    discountValue: Joi.number().positive().required().messages({
        'any.required': 'Giá trị giảm giá không được để trống.',
        'number.positive': 'Giá trị giảm giá phải là số dương.'
    }),
    minOrderValue: Joi.number().min(0).default(0).messages({
        'number.min': 'Giá trị đơn hàng tối thiểu không được nhỏ hơn 0.'
    }),
    maxDiscount: Joi.number().positive().allow(null).optional().messages({
        'number.positive': 'Mức giảm tối đa phải là số dương.'
    }),
    usageLimit: Joi.number().integer().min(0).default(0).messages({
        'number.min': 'Giới hạn sử dụng không được nhỏ hơn 0.'
    }),
    startDate: Joi.date().required().messages({
        'any.required': 'Ngày bắt đầu không được để trống.',
        'date.base': 'Ngày bắt đầu không đúng định dạng ngày tháng.'
    }),
    endDate: Joi.date().greater(Joi.ref('startDate')).required().messages({
        'any.required': 'Ngày kết thúc không được để trống.',
        'date.base': 'Ngày kết thúc không đúng định dạng ngày tháng.',
        'date.greater': 'Ngày kết thúc phải lớn hơn ngày bắt đầu.'
    }),
    active: Joi.boolean().default(true)
});

export const updateCouponSchema = nonEmptyUpdate(Joi.object({
    code: Joi.string().trim().max(50).uppercase().optional().messages({
        'string.empty': 'Mã coupon không được để trống nếu cung cấp.',
        'string.max': 'Mã coupon không được vượt quá 50 ký tự.'
    }),
    discountType: Joi.string().valid('PERCENTAGE', 'FIXED').optional().messages({
        'any.only': 'Loại giảm giá chỉ có thể là PERCENTAGE hoặc FIXED.'
    }),
    discountValue: Joi.number().positive().optional().messages({
        'number.positive': 'Giá trị giảm giá phải là số dương.'
    }),
    minOrderValue: Joi.number().min(0).optional().messages({
        'number.min': 'Giá trị đơn hàng tối thiểu không được nhỏ hơn 0.'
    }),
    maxDiscount: Joi.number().positive().allow(null).optional().messages({
        'number.positive': 'Mức giảm tối đa phải là số dương.'
    }),
    usageLimit: Joi.number().integer().min(0).optional().messages({
        'number.min': 'Giới hạn sử dụng không được nhỏ hơn 0.'
    }),
    startDate: Joi.date().optional().messages({
        'date.base': 'Ngày bắt đầu không đúng định dạng ngày tháng.'
    }),
    endDate: Joi.date().greater(Joi.ref('startDate')).optional().messages({
        'date.base': 'Ngày kết thúc không đúng định dạng ngày tháng.',
        'date.greater': 'Ngày kết thúc phải lớn hơn ngày bắt đầu.'
    }),
    active: Joi.boolean().optional()
}));

export const validateCouponSchema = Joi.object({
    code: Joi.string().trim().uppercase().required().messages({
        'any.required': 'Mã coupon cần xác thực không được để trống.',
        'string.empty': 'Mã coupon cần xác thực không được để trống.'
    }),
    orderSubtotal: Joi.number().positive().required().messages({
        'any.required': 'Tổng tiền đơn tạm tính không được để trống.',
        'number.positive': 'Tổng tiền đơn tạm tính phải là số dương.'
    }),
    customerId: Joi.number().integer().positive().optional().messages({
        'number.base': 'ID khách hàng phải là số nguyên.'
    })
});
