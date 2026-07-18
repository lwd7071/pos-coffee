import Joi from 'joi';

export const createExpenseCategorySchema = Joi.object({
    name: Joi.string().trim().max(100).required().messages({
        'any.required': 'Tên danh mục chi phí không được để trống.',
        'string.empty': 'Tên danh mục chi phí không được để trống.',
        'string.max': 'Tên danh mục chi phí không được vượt quá 100 ký tự.'
    }),
    description: Joi.string().trim().max(255).allow('', null).optional().messages({
        'string.max': 'Mô tả danh mục không được vượt quá 255 ký tự.'
    })
});

export const createCashTransactionSchema = Joi.object({
    type: Joi.string().valid('INCOME', 'EXPENSE').required().messages({
        'any.required': 'Loại giao dịch thu/chi không được để trống.',
        'any.only': 'Loại giao dịch chỉ có thể là INCOME hoặc EXPENSE.'
    }),
    referenceType: Joi.string().valid('MANUAL').default('MANUAL').optional().messages({
        'any.only': 'Giao dịch thủ công bắt buộc phải có loại tham chiếu là MANUAL.'
    }),
    paymentMethod: Joi.string().valid('CASH', 'BANKING', 'MOMO', 'VNPAY').required().messages({
        'any.required': 'Phương thức thanh toán không được để trống.',
        'any.only': 'Phương thức thanh toán chỉ có thể là CASH, BANKING, MOMO hoặc VNPAY.'
    }),
    amount: Joi.number().positive().required().messages({
        'any.required': 'Số tiền không được để trống.',
        'number.positive': 'Số tiền giao dịch phải là số dương lớn hơn 0.'
    }),
    description: Joi.string().trim().min(10).required().messages({
        'any.required': 'Nội dung giao dịch không được để trống.',
        'string.empty': 'Nội dung giao dịch không được để trống.',
        'string.min': 'Nội dung giao dịch phải chứa ít nhất 10 ký tự giải trình.'
    }),
    expenseCategoryId: Joi.number().integer().positive().allow(null).optional().messages({
        'number.base': 'ID danh mục chi phí phải là số nguyên.'
    }),
    orderId: Joi.any().allow(null).optional() // Luôn là null theo business rule
});
