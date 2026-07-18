import Joi from 'joi';

const orderItemSchema = Joi.object({
    productId: Joi.number().integer().positive().required().messages({
        'any.required': 'Mã sản phẩm không được để trống.',
        'number.base': 'Mã sản phẩm phải là số nguyên.'
    }),
    quantity: Joi.number().integer().min(1).required().messages({
        'any.required': 'Số lượng sản phẩm không được để trống.',
        'number.min': 'Số lượng mua phải từ 1 trở lên.'
    }),
    notes: Joi.string().trim().allow('').optional()
});

export const createOrderSchema = Joi.object({
    orderType: Joi.string().valid('IN_STORE', 'ONLINE').required().messages({
        'any.required': 'Loại đơn hàng không được để trống.',
        'any.only': 'Loại đơn hàng chỉ có thể là IN_STORE hoặc ONLINE.'
    }),
    tableId: Joi.number().integer().positive().allow(null).optional().messages({
        'number.base': 'ID bàn ăn phải là số nguyên.'
    }),
    addressId: Joi.number().integer().positive().allow(null).optional().messages({
        'number.base': 'ID địa chỉ nhận hàng phải là số nguyên.'
    }),
    customerId: Joi.number().integer().positive().allow(null).optional().messages({
        'number.base': 'ID khách hàng phải là số nguyên.'
    }),
    couponCode: Joi.string().trim().uppercase().allow('', null).optional(),
    paymentMethod: Joi.string().valid('CASH', 'MOMO', 'VNPAY', 'BANKING').required().messages({
        'any.required': 'Phương thức thanh toán không được để trống.',
        'any.only': 'Phương thức thanh toán chỉ có thể là CASH, MOMO, VNPAY hoặc BANKING.'
    }),
    items: Joi.array().items(orderItemSchema).min(1).required().messages({
        'any.required': 'Danh sách sản phẩm mua không được để trống.',
        'array.min': 'Đơn hàng phải chứa ít nhất 1 sản phẩm.'
    })
});

export const updateOrderStatusSchema = Joi.object({
    status: Joi.string().valid('PENDING', 'PROCESSING', 'COMPLETED', 'CANCELLED').required().messages({
        'any.required': 'Trạng thái cập nhật không được để trống.',
        'any.only': 'Trạng thái chỉ có thể là PENDING, PROCESSING, COMPLETED hoặc CANCELLED.'
    })
});
