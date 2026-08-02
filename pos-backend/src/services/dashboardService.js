import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc.js';
import timezone from 'dayjs/plugin/timezone.js';
import isoWeek from 'dayjs/plugin/isoWeek.js';
import { Prisma } from '@prisma/client';
import prisma from '../config/prisma.js';
import { getLowStockIngredients } from './ingredientService.js';

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(isoWeek);

const TZ = 'Asia/Ho_Chi_Minh';

/**
 * Helper to convert local ICT dates to UTC start and end bounds
 * @param {string|Date} [startDate]
 * @param {string|Date} [endDate]
 */
export function getUTCRangeFromICTDates(startDate, endDate) {
    const start = startDate ? dayjs.tz(startDate, TZ) : dayjs().tz(TZ);
    const end = endDate ? dayjs.tz(endDate, TZ) : dayjs().tz(TZ);
    return {
        startUTC: start.startOf('day').utc().toDate(),
        endUTC: end.endOf('day').utc().toDate(),
    };
}

/**
 * Lấy tổng quan hôm nay (theo múi giờ UTC+7)
 */
export const getTodayOverview = async () => {
    const { startUTC, endUTC } = getUTCRangeFromICTDates();

    // 1. Thống kê quỹ thu chi hôm nay
    const transactionSums = await prisma.cashTransaction.groupBy({
        by: ['type'],
        _sum: {
            amount: true
        },
        where: {
            createdAt: {
                gte: startUTC,
                lte: endUTC
            }
        }
    });

    let revenue = 0;
    let expense = 0;

    transactionSums.forEach(item => {
        const sum = item._sum.amount ? Number(item._sum.amount) : 0;
        if (item.type === 'INCOME') {
            revenue = sum;
        } else if (item.type === 'EXPENSE') {
            expense = sum;
        }
    });

    // 2. Thống kê trạng thái đơn hàng phát sinh hôm nay
    const orderGroups = await prisma.order.groupBy({
        by: ['status'],
        _count: {
            id: true
        },
        where: {
            createdAt: {
                gte: startUTC,
                lte: endUTC
            }
        }
    });

    const orders = {
        PENDING: 0,
        PROCESSING: 0,
        COMPLETED: 0,
        CANCELLED: 0
    };

    orderGroups.forEach(item => {
        if (Object.prototype.hasOwnProperty.call(orders, item.status)) {
            orders[item.status] = item._count.id;
        }
    });

    // 3. Số bàn ăn đang có khách (OCCUPIED)
    const occupiedTables = await prisma.table.count({
        where: {
            status: 'OCCUPIED'
        }
    });

    // 4. Số lượng nguyên liệu dưới định mức tồn kho tối thiểu
    const lowStockIngredients = await getLowStockIngredients();
    const lowStockCount = lowStockIngredients.length;

    return {
        revenue,
        expense,
        profit: revenue - expense,
        orders,
        occupiedTables,
        lowStockCount
    };
};

/**
 * Thống kê doanh thu, chi phí, lợi nhuận theo kỳ (daily, weekly, monthly)
 * @param {string} startDate
 * @param {string} endDate
 * @param {string} period
 */
export const getRevenueStats = async (startDate, endDate, period) => {
    const { startUTC, endUTC } = getUTCRangeFromICTDates(startDate, endDate);

    const truncUnitMap = { daily: 'day', weekly: 'week', monthly: 'month' };
    const unit = truncUnitMap[period] || 'day';
    const sqlUnit = Prisma.raw(`'${unit}'`);

    const stats = await prisma.$queryRaw`
        SELECT 
            DATE_TRUNC(${sqlUnit}, "created_at" AT TIME ZONE 'Asia/Ho_Chi_Minh') AS period_start,
            SUM(CASE WHEN type = 'INCOME' THEN amount ELSE 0 END) AS revenue,
            SUM(CASE WHEN type = 'EXPENSE' THEN amount ELSE 0 END) AS expense
        FROM "cash_transactions"
        WHERE "created_at" >= ${startUTC} AND "created_at" <= ${endUTC}
        GROUP BY period_start
        ORDER BY period_start ASC
    `;

    return stats.map(row => {
        // LƯU Ý BẮT BUỘC: Phép toán AT TIME ZONE đổi kiểu từ timestamptz về timestamp without time zone.
        // Bắt buộc dùng dayjs.utc(row.period_start) để format/parse, không dùng dayjs() trần hay .tz().
        const start = dayjs.utc(row.period_start);
        
        let key = '';
        let label = '';
        let startStr = '';
        let endStr = '';

        const revenue = row.revenue ? Number(row.revenue) : 0;
        const expense = row.expense ? Number(row.expense) : 0;
        const profit = revenue - expense;

        if (period === 'daily') {
            key = start.format('YYYY-MM-DD');
            label = start.format('DD/MM/YYYY');
            startStr = key;
            endStr = key;
        } else if (period === 'weekly') {
            const end = start.endOf('isoWeek');
            const weekNum = String(start.isoWeek()).padStart(2, '0');
            key = `${start.format('YYYY')}-W${weekNum}`;
            label = `${start.format('DD/MM')} - ${end.format('DD/MM')}`;
            startStr = start.format('YYYY-MM-DD');
            endStr = end.format('YYYY-MM-DD');
        } else if (period === 'monthly') {
            const end = start.endOf('month');
            key = start.format('YYYY-MM');
            label = `Tháng ${start.format('MM/YYYY')}`;
            startStr = start.format('YYYY-MM-DD');
            endStr = end.format('YYYY-MM-DD');
        }

        return {
            key,
            label,
            startDate: startStr,
            endDate: endStr,
            revenue,
            expense,
            profit
        };
    });
};

/**
 * Lấy danh sách sản phẩm bán chạy nhất
 * @param {string} startDate
 * @param {string} endDate
 * @param {number} [limit]
 */
export const getTopProducts = async (startDate, endDate, limit) => {
    const { startUTC, endUTC } = getUTCRangeFromICTDates(startDate, endDate);
    const limitVal = limit ? parseInt(limit, 10) : 5;

    const products = await prisma.$queryRaw`
        SELECT 
            oi.product_id AS "productId",
            p.name AS "name",
            p.image_url AS "imageUrl",
            SUM(oi.quantity) AS "quantity",
            SUM(oi.quantity * oi.unit_price) AS "totalRevenue"
        FROM "order_items" oi
        JOIN "products" p ON oi.product_id = p.id
        JOIN "orders" o ON oi.order_id = o.id
        WHERE o.status = 'COMPLETED'
          AND o.created_at >= ${startUTC}
          AND o.created_at <= ${endUTC}
        GROUP BY oi.product_id, p.name, p.image_url
        ORDER BY "quantity" DESC
        LIMIT ${limitVal}
    `;

    return products.map(item => ({
        productId: item.productId,
        name: item.name,
        imageUrl: item.imageUrl,
        quantity: item.quantity ? Number(item.quantity) : 0,
        totalRevenue: item.totalRevenue ? Number(item.totalRevenue) : 0
    }));
};

/**
 * Thống kê đơn hàng
 * @param {string} startDate
 * @param {string} endDate
 */
export const getOrderStats = async (startDate, endDate) => {
    const { startUTC, endUTC } = getUTCRangeFromICTDates(startDate, endDate);

    const orderGroups = await prisma.order.groupBy({
        by: ['status'],
        _count: {
            id: true
        },
        _sum: {
            total: true
        },
        where: {
            createdAt: {
                gte: startUTC,
                lte: endUTC
            }
        }
    });

    const ordersByStatus = {
        PENDING: 0,
        PROCESSING: 0,
        COMPLETED: 0,
        CANCELLED: 0
    };

    let totalOrders = 0;
    let totalCompletedAmount = 0;
    let completedOrdersCount = 0;

    orderGroups.forEach(group => {
        const count = group._count.id;
        totalOrders += count;

        if (Object.prototype.hasOwnProperty.call(ordersByStatus, group.status)) {
            ordersByStatus[group.status] = count;
        }

        if (group.status === 'COMPLETED') {
            completedOrdersCount = count;
            totalCompletedAmount = group._sum.total ? Number(group._sum.total) : 0;
        }
    });

    const averageOrderValue = completedOrdersCount > 0 ? totalCompletedAmount / completedOrdersCount : 0;

    return {
        totalOrders,
        totalCompletedAmount,
        averageOrderValue,
        ordersByStatus
    };
};
