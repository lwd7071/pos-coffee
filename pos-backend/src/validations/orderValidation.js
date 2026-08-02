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
    fulfillmentType: Joi.when('orderType', {
        is: 'ONLINE',
        then: Joi.string().valid('DELIVERY', 'TAKEAWAY').required().messages({
            'any.required': 'Đơn hàng ONLINE bắt buộc phải có hình thức nhận hàng.',
            'any.only': 'Hình thức nhận hàng chỉ có thể là DELIVERY hoặc TAKEAWAY.'
        }),
        otherwise: Joi.forbidden().messages({
            'any.unknown': 'Đơn hàng IN_STORE không được có hình thức DELIVERY hoặc TAKEAWAY.'
        })
    }),
    tableId: Joi.when('orderType', {
        is: 'ONLINE',
        then: Joi.forbidden().messages({
            'any.unknown': 'Đơn hàng ONLINE không được gán bàn.'
        }),
        otherwise: Joi.number().integer().positive().allow(null).optional().messages({
            'number.base': 'ID bàn ăn phải là số nguyên.'
        })
    }),
    addressId: Joi.when('fulfillmentType', {
        is: 'DELIVERY',
        then: Joi.number().integer().positive().required().messages({
            'any.required': 'DELIVERY bắt buộc phải có địa chỉ giao hàng.',
            'number.base': 'ID địa chỉ nhận hàng phải là số nguyên.'
        }),
        otherwise: Joi.forbidden().messages({
            'any.unknown': 'Chỉ đơn hàng DELIVERY mới được có địa chỉ giao hàng.'
        })
    }),
    customerId: Joi.number().integer().positive().allow(null).optional().messages({
        'number.base': 'ID khách hàng phải là số nguyên.'
    }),
    couponCode: Joi.string().trim().uppercase().allow('', null).optional(),
    paymentMethod: Joi.string().valid('CASH', 'BANKING', 'MOMO', 'VNPAY').required(),
    paymentAccountId: Joi.when('paymentMethod', {
        is: 'CASH',
        then: Joi.forbidden(),
        otherwise: Joi.number().integer().positive().required()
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
