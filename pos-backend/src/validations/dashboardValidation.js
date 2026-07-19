import Joi from 'joi';
import dayjs from 'dayjs';

// Base validation rules for date range
const baseDateRules = {
    startDate: Joi.date().iso()
        .default(() => dayjs().subtract(30, 'day').format('YYYY-MM-DD'))
        .messages({
            'date.format': 'startDate phải ở định dạng ISO 8601.'
        }),
    endDate: Joi.date().iso()
        .min(Joi.ref('startDate'))
        .default(() => dayjs().format('YYYY-MM-DD'))
        .messages({
            'date.format': 'endDate phải ở định dạng ISO 8601.',
            'date.min': 'endDate không được nhỏ hơn startDate.'
        })
};

// Schema for GET /api/v1/dashboard/revenue
export const getRevenueSchema = Joi.object({
    ...baseDateRules,
    period: Joi.string().valid('daily', 'weekly', 'monthly').default('daily').messages({
        'any.only': 'period chỉ nhận giá trị: daily, weekly, monthly.'
    })
}).custom((value, helpers) => {
    const { startDate, endDate, period } = value;
    if (startDate && endDate) {
        const start = dayjs(startDate);
        const end = dayjs(endDate);
        const diffDays = end.diff(start, 'day');

        if (period === 'daily' && diffDays > 90) {
            return helpers.message({ message: 'Khoảng thời gian thống kê hàng ngày (daily) không được vượt quá 90 ngày.' });
        }
        if (period === 'weekly' && diffDays > 730) {
            return helpers.message({ message: 'Khoảng thời gian thống kê hàng tuần (weekly) không được vượt quá 2 năm (104 tuần).' });
        }
        if (period === 'monthly' && diffDays > 1825) {
            return helpers.message({ message: 'Khoảng thời gian thống kê hàng tháng (monthly) không được vượt quá 5 năm (60 tháng).' });
        }
    }
    return value;
});

// Schema for GET /api/v1/dashboard/top-products
export const getTopProductsSchema = Joi.object({
    ...baseDateRules,
    limit: Joi.number().integer().min(1).max(50).default(5).messages({
        'number.base': 'limit phải là số nguyên.',
        'number.min': 'limit phải lớn hơn hoặc bằng 1.',
        'number.max': 'limit không được vượt quá 50.'
    })
});

// Schema for GET /api/v1/dashboard/order-stats
export const getOrderStatsSchema = Joi.object({
    ...baseDateRules
});
