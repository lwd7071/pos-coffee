import { errorForStatus } from '../errors/AppError.js';
import prisma from '../config/prisma.js';

export const getOrders = async (
    filters = {},
    pagination = {},
    currentUser = null
) => {
    const { status, orderType, search, startDate, endDate } = filters;
    const { skip, limit } = pagination;
    const where = {};

    if (
        currentUser?.roles &&
        !currentUser.roles.some(role => ['ADMIN', 'STAFF'].includes(role))
    ) {
        where.customerId = currentUser.id;
    }

    if (status) where.status = status;
    if (orderType) where.orderType = orderType;
    if (search) {
        where.orderCode = { contains: search, mode: 'insensitive' };
    }
    if (startDate || endDate) {
        where.createdAt = {};
        if (startDate) where.createdAt.gte = new Date(startDate);
        if (endDate) where.createdAt.lte = new Date(endDate);
    }

    const [orders, total] = await prisma.$transaction([
        prisma.order.findMany({
            where,
            skip,
            take: limit,
            include: {
                customer: { select: { id: true, name: true, email: true } },
                staff: { select: { id: true, name: true } },
                table: true,
                payments: { include: { paymentAccount: true } },
                review: {
                    select: {
                        id: true,
                        rating: true,
                        comment: true,
                        createdAt: true
                    }
                }
            },
            orderBy: { createdAt: 'desc' }
        }),
        prisma.order.count({ where })
    ]);

    return { orders, total };
};

export const getOrderById = async (id, userId, roles) => {
    const order = await prisma.order.findUnique({
        where: { id },
        include: {
            customer: {
                select: { id: true, name: true, email: true, phone: true }
            },
            staff: { select: { id: true, name: true } },
            address: true,
            table: true,
            coupon: true,
            orderItems: {
                include: {
                    product: {
                        select: { id: true, name: true, imageUrl: true }
                    }
                }
            },
            orderStatusHistory: {
                include: {
                    user: { select: { id: true, name: true } }
                },
                orderBy: { createdAt: 'asc' }
            },
            payments: { include: { paymentAccount: true } }
        }
    });

    if (!order) {
        throw errorForStatus(404, 'Đơn hàng không tồn tại.');
    }

    const isStaffOrAdmin = roles.some(role =>
        ['ADMIN', 'STAFF'].includes(role)
    );
    if (!isStaffOrAdmin && order.customerId !== userId) {
        throw errorForStatus(403, 'Bạn không có quyền xem chi tiết đơn hàng này.');
    }

    return order;
};
