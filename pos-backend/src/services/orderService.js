import prisma from '../config/prisma.js';
import { generateOrderCode } from '../utils/orderCode.js';
import * as couponService from './couponService.js';
import { getIO } from '../config/socket.js';

/**
 * Lấy danh sách đơn hàng (phân trang, lọc theo trạng thái, loại đơn, ngày tạo...)
 * @param {Object} filters - Lọc đơn hàng
 * @param {Object} pagination - Phân trang { skip, limit }
 */
export const getOrders = async (filters = {}, pagination = {}) => {
    const { status, orderType, search, startDate, endDate } = filters;
    const { skip, limit } = pagination;

    const where = {};

    if (status) {
        where.status = status;
    }

    if (orderType) {
        where.orderType = orderType;
    }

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
                customer: {
                    select: { id: true, name: true, email: true }
                },
                staff: {
                    select: { id: true, name: true }
                },
                table: true,
                payments: true
            },
            orderBy: { createdAt: 'desc' }
        }),
        prisma.order.count({ where })
    ]);

    return { orders, total };
};

/**
 * Lấy chi tiết đơn hàng theo ID
 * @param {number} id - Order ID
 * @param {number} userId - ID người dùng hiện tại
 * @param {Array<string>} roles - Danh sách vai trò của người dùng hiện tại
 */
export const getOrderById = async (id, userId, roles) => {
    const order = await prisma.order.findUnique({
        where: { id },
        include: {
            customer: {
                select: { id: true, name: true, email: true, phone: true }
            },
            staff: {
                select: { id: true, name: true }
            },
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
                    user: {
                        select: { id: true, name: true }
                    }
                },
                orderBy: { createdAt: 'asc' }
            },
            payments: true
        }
    });

    if (!order) {
        throw { status: 404, message: 'Đơn hàng không tồn tại.' };
    }

    // Nếu người dùng không phải ADMIN/STAFF thì chỉ được xem đơn hàng của chính họ
    const isStaffOrAdmin = roles.some(role => ['ADMIN', 'STAFF'].includes(role));
    if (!isStaffOrAdmin && order.customerId !== userId) {
        throw { status: 403, message: 'Bạn không có quyền xem chi tiết đơn hàng này.' };
    }

    return order;
};

/**
 * Tạo đơn hàng mới
 * @param {Object} currentUser - Thông tin người dùng hiện tại { id, roles }
 * @param {Object} orderData - Dữ liệu đơn hàng
 */
export const createOrder = async (currentUser, orderData) => {
    const { orderType, tableId, addressId, couponCode, paymentMethod, items, customerId } = orderData;

    // Phân vai: Nếu người tạo đơn là ADMIN/STAFF thì họ là nhân viên, customerId (nếu có) là khách thành viên
    let userId = currentUser.id;
    let staffId = null;
    const isStaffOrAdmin = currentUser.roles.some(role => ['ADMIN', 'STAFF'].includes(role));
    if (isStaffOrAdmin) {
        staffId = currentUser.id;
        userId = customerId || null; // null = đơn tại quầy khách vãng lai
    }

    // 0. Validate tổ hợp orderType + paymentMethod hợp lệ
    const validPaymentMethods = {
        'IN_STORE': ['CASH', 'MOMO', 'BANKING'],
        'ONLINE': ['MOMO', 'CASH'] // CASH ở đây = COD
    };

    if (!validPaymentMethods[orderType]?.includes(paymentMethod)) {
        throw {
            status: 400,
            message: `Phương thức thanh toán "${paymentMethod}" không hợp lệ cho loại đơn hàng "${orderType}".`
        };
    }

    // 1. Kiểm tra tính hợp lệ của từng sản phẩm và lấy giá thực tế từ DB
    const productIds = items.map(item => item.productId);
    const products = await prisma.product.findMany({
        where: { id: { in: productIds } }
    });

    if (products.length !== productIds.length) {
        throw { status: 400, message: 'Có sản phẩm trong danh sách không tồn tại.' };
    }

    // Kiểm tra xem có sản phẩm nào không ở trạng thái ACTIVE
    const inactiveProducts = products.filter(p => p.status !== 'ACTIVE');
    if (inactiveProducts.length > 0) {
        throw { 
            status: 400, 
            message: `Sản phẩm "${inactiveProducts[0].name}" đã ngưng hoạt động hoặc hết hàng.` 
        };
    }

    // Tính toán tạm tính (subtotal)
    let subtotal = 0;
    const itemsWithPrices = items.map(item => {
        const product = products.find(p => p.id === item.productId);
        const itemPrice = Number(product.price);
        subtotal += itemPrice * item.quantity;
        return {
            productId: item.productId,
            quantity: item.quantity,
            unitPrice: itemPrice,
            notes: item.notes || null
        };
    });

    const orderCode = generateOrderCode();

    // 2. Thực thi transaction (coupon validation nằm trong đây để tránh race condition)
    const newOrder = await prisma.$transaction(async (tx) => {
        // Validate coupon bên trong transaction để lock row chống race condition
        let discountAmount = 0;
        let coupon = null;

        if (couponCode && couponCode.trim()) {
            const couponRecord = await tx.coupon.findFirst({
                where: {
                    code: { equals: couponCode.trim(), mode: 'insensitive' }
                }
            });

            if (!couponRecord) throw { status: 404, message: 'Mã giảm giá không tồn tại.' };
            if (!couponRecord.active) throw { status: 400, message: 'Mã giảm giá đã ngưng hoạt động.' };

            const now = new Date();
            if (now < new Date(couponRecord.startDate)) throw { status: 400, message: 'Mã giảm giá chưa đến thời gian có hiệu lực.' };
            if (now > new Date(couponRecord.endDate)) throw { status: 400, message: 'Mã giảm giá đã hết hạn sử dụng.' };

            if (Number(subtotal) < Number(couponRecord.minOrderValue)) {
                throw { status: 400, message: `Giá trị đơn hàng chưa đạt mức tối thiểu ${Number(couponRecord.minOrderValue).toLocaleString('vi-VN')}đ để sử dụng mã này.` };
            }

            if (couponRecord.usageLimit > 0 && couponRecord.usedCount >= couponRecord.usageLimit) {
                throw { status: 400, message: 'Mã giảm giá đã hết lượt sử dụng trên hệ thống.' };
            }

            if (userId) {
                const userUsage = await tx.couponUsage.findFirst({
                    where: { couponId: couponRecord.id, userId: parseInt(userId) }
                });
                if (userUsage) throw { status: 400, message: 'Bạn đã sử dụng mã giảm giá này cho một đơn hàng trước đó.' };
            }

            // Tính số tiền giảm
            const value = Number(couponRecord.discountValue);
            if (couponRecord.discountType === 'FIXED') {
                discountAmount = value;
            } else if (couponRecord.discountType === 'PERCENTAGE') {
                discountAmount = subtotal * (value / 100);
                if (couponRecord.maxDiscount !== null) {
                    discountAmount = Math.min(discountAmount, Number(couponRecord.maxDiscount));
                }
            }
            discountAmount = Math.max(0, Math.min(discountAmount, subtotal));
            coupon = couponRecord;
        }

        const total = subtotal - discountAmount;
        // Kiểm tra loại đơn hàng và các ràng buộc đi kèm
        if (orderType === 'IN_STORE') {
            if (addressId) {
                throw { status: 400, message: 'Đơn hàng tại quầy không được gán địa chỉ giao hàng.' };
            }
            if (tableId) {
                const table = await tx.table.findUnique({ where: { id: tableId } });
                if (!table) throw { status: 404, message: 'Bàn ăn không tồn tại.' };
                // Đổi trạng thái bàn thành OCCUPIED (giữ nguyên để ghi đè phòng khi đang AVAILABLE)
                await tx.table.update({
                    where: { id: tableId },
                    data: { status: 'OCCUPIED' }
                });
            }
        } else if (orderType === 'ONLINE') {
            if (tableId) {
                throw { status: 400, message: 'Đơn hàng trực tuyến không được gán bàn ăn.' };
            }
            if (!addressId) {
                throw { status: 400, message: 'Đơn hàng trực tuyến bắt buộc phải có địa chỉ giao hàng.' };
            }
            const address = await tx.address.findFirst({
                where: { id: addressId, userId }
            });
            if (!address) {
                throw { status: 400, message: 'Địa chỉ giao hàng không hợp lệ hoặc không phải của bạn.' };
            }
        }

        // Tạo Order
        const order = await tx.order.create({
            data: {
                orderCode,
                customerId: userId || null,
                orderType,
                status: 'PENDING',
                subtotal,
                discountAmount,
                total,
                couponId: coupon ? coupon.id : null,
                staffId: staffId || null,
                tableId: orderType === 'IN_STORE' ? tableId : null,
                addressId: orderType === 'ONLINE' ? addressId : null
            }
        });

        // Tạo OrderItems
        await tx.orderItem.createMany({
            data: itemsWithPrices.map(item => ({
                orderId: order.id,
                ...item
            }))
        });

        // Ghi lịch sử trạng thái
        await tx.orderStatusHistory.create({
            data: {
                orderId: order.id,
                newStatus: 'PENDING',
                updatedBy: staffId || userId || null
            }
        });

        // Tạo bản ghi Payment ở trạng thái PENDING
        const payment = await tx.payment.create({
            data: {
                orderId: order.id,
                method: paymentMethod,
                amount: total,
                status: 'PENDING'
            }
        });

        // Ghi nhận Coupon usage
        if (coupon && userId) {
            await tx.couponUsage.create({
                data: {
                    couponId: coupon.id,
                    userId,
                    orderId: order.id
                }
            });

            await tx.coupon.update({
                where: { id: coupon.id },
                data: { usedCount: { increment: 1 } }
            });
        }

        // 4. Nếu là đơn hàng tại quầy (IN_STORE) và trả tiền mặt (CASH) -> Hoàn tất ngay
        if (orderType === 'IN_STORE' && paymentMethod === 'CASH') {
            // Cập nhật Payment sang COMPLETED
            await tx.payment.update({
                where: { id: payment.id },
                data: {
                    status: 'COMPLETED',
                    paidAt: new Date()
                }
            });

            // Cập nhật Order sang COMPLETED
            await tx.order.update({
                where: { id: order.id },
                data: { status: 'COMPLETED' }
            });

            // Ghi lịch sử trạng thái COMPLETED
            await tx.orderStatusHistory.create({
                data: {
                    orderId: order.id,
                    oldStatus: 'PENDING',
                    newStatus: 'COMPLETED',
                    updatedBy: staffId || null
                }
            });

            // Ghi nhận dòng tiền INCOME
            await tx.cashTransaction.create({
                data: {
                    type: 'INCOME',
                    referenceType: 'ORDER',
                    paymentMethod: 'CASH',
                    amount: total,
                    description: `Thanh toán tiền mặt cho đơn hàng ${orderCode}`,
                    orderId: order.id,
                    createdBy: staffId || null
                }
            });

            // Khấu trừ tồn kho nguyên liệu dựa trên công thức chế biến kèm Stock Guard & Safety Gate
            await deductStockForOrder(tx, itemsWithPrices);

            order.status = 'COMPLETED';

        }

        return order;
    });

    // Phát socket realtime báo có đơn hàng mới (bọc try-catch phòng khi test chạy độc lập không bật socket)
    try {
        const io = getIO();
        io.emit('order:new', newOrder);

        // Phát thêm trạng thái bàn ăn nếu có gán bàn
        if (tableId) {
            const updatedTable = await prisma.table.findUnique({ where: { id: tableId } });
            if (updatedTable) {
                io.emit('table:statusUpdated', updatedTable);
            }
        }

        // Nếu là đơn tại quầy thanh toán tiền mặt thì đã trừ kho ngay trong transaction
        if (orderType === 'IN_STORE' && paymentMethod === 'CASH') {
            await checkAndEmitStockAlerts(items);
        }
    } catch (e) {
        // Socket errors must not crash or rollback the core business transaction
    }

    return newOrder;
};

/**
 * Cập nhật trạng thái đơn hàng (PENDING -> PROCESSING -> COMPLETED hoặc CANCELLED)
 * @param {number} id - Order ID
 * @param {string} status - Trạng thái mới
 * @param {number} updatedByUserId - ID người thực hiện cập nhật
 */
export const updateOrderStatus = async (id, status, updatedByUserId) => {
    const order = await prisma.order.findUnique({
        where: { id },
        include: { orderItems: true, payments: true }
    });

    if (!order) {
        throw { status: 404, message: 'Đơn hàng không tồn tại.' };
    }

    // Guard: Đơn hàng đã COMPLETED không được phép thay đổi trạng thái
    if (order.status === 'COMPLETED') {
        throw { status: 400, message: 'Đơn hàng đã hoàn thành, không thể thay đổi trạng thái.' };
    }

    // Guard: Đơn hàng đã CANCELLED không được phép thay đổi trạng thái
    if (order.status === 'CANCELLED') {
        throw { status: 400, message: 'Đơn hàng đã bị hủy, không thể thay đổi trạng thái.' };
    }

    // Luật chuyển đổi trạng thái đơn hàng
    const validTransitions = {
        'PENDING': ['PROCESSING', 'CANCELLED', 'COMPLETED'],
        'PROCESSING': ['COMPLETED', 'CANCELLED']
    };

    if (!validTransitions[order.status]?.includes(status)) {
        throw { 
            status: 400, 
            message: `Không thể chuyển đổi trạng thái đơn hàng từ ${order.status} sang ${status}.` 
        };
    }

    const updatedOrder = await prisma.$transaction(async (tx) => {
        // Cập nhật trạng thái đơn hàng
        const orderUpdated = await tx.order.update({
            where: { id },
            data: { status }
        });

        // Ghi nhận lịch sử thay đổi trạng thái
        await tx.orderStatusHistory.create({
            data: {
                orderId: id,
                oldStatus: order.status,
                newStatus: status,
                updatedBy: updatedByUserId
            }
        });

        // Xử lý các nghiệp vụ đi kèm tùy theo trạng thái mới
        if (status === 'COMPLETED') {
            // 1. Cập nhật trạng thái thanh toán sang COMPLETED
            const pendingPayment = order.payments.find(p => p.status === 'PENDING');
            if (pendingPayment) {
                await tx.payment.update({
                    where: { id: pendingPayment.id },
                    data: {
                        status: 'COMPLETED',
                        paidAt: new Date()
                    }
                });
            }

            const activePayment = pendingPayment || order.payments[0];

            // 2. Ghi nhận dòng tiền INCOME
            await tx.cashTransaction.create({
                data: {
                    type: 'INCOME',
                    referenceType: 'ORDER',
                    paymentMethod: activePayment ? activePayment.method : 'CASH',
                    amount: order.total,
                    description: `Doanh thu đơn hàng ${order.orderCode} (Xác nhận hoàn thành)`,
                    orderId: order.id,
                    createdBy: updatedByUserId
                }
            });

            // 3. Khấu trừ kho nguyên liệu dựa trên công thức chế biến kèm Stock Guard & Safety Gate
            if (order.orderItems) {
                await deductStockForOrder(tx, order.orderItems);
            }
        } else if (status === 'CANCELLED') {

            // 1. Giải phóng bàn ăn
            if (order.tableId) {
                await tx.table.update({
                    where: { id: order.tableId },
                    data: { status: 'AVAILABLE' }
                });
            }

            // 2. Cập nhật Payment sang FAILED
            const pendingPayment = order.payments.find(p => p.status === 'PENDING');
            if (pendingPayment) {
                await tx.payment.update({
                    where: { id: pendingPayment.id },
                    data: { status: 'FAILED' }
                });
            }

            // 3. Hoàn trả lượt sử dụng Coupon (nếu có dùng coupon)
            if (order.couponId && order.customerId) {
                const usage = await tx.couponUsage.findFirst({
                    where: {
                        couponId: order.couponId,
                        userId: order.customerId,
                        orderId: order.id
                    }
                });

                if (usage) {
                    await tx.couponUsage.delete({
                        where: { id: usage.id }
                    });

                    await tx.coupon.update({
                        where: { id: order.couponId },
                        data: { usedCount: { decrement: 1 } }
                    });
                }
            }
        }

        return orderUpdated;
    });

    // Phát socket realtime báo cập nhật trạng thái đơn
    try {
        const io = getIO();
        io.emit('order:statusUpdated', updatedOrder);

        // Phát thêm trạng thái bàn nếu bàn được giải phóng về AVAILABLE khi HỦY ĐƠN (CANCELLED)
        if (order.tableId && status === 'CANCELLED') {
            const updatedTable = await prisma.table.findUnique({ where: { id: order.tableId } });
            if (updatedTable) {
                io.emit('table:statusUpdated', updatedTable);
            }
        }


        // Kiểm tra và phát cảnh báo tồn kho thấp khi hoàn thành đơn
        if (status === 'COMPLETED') {
            await checkAndEmitStockAlerts(order.orderItems || []);
        }
    } catch (e) {
        // Socket errors must not crash or rollback the core business transaction
    }

    return updatedOrder;
};

/**
 * Kiểm tra các nguyên liệu bị ảnh hưởng bởi danh sách items,
 * nếu rơi xuống dưới minStock thì phát sự kiện stock:lowAlert.
 * @param {Array} items - Mảng các order items
 */
export const checkAndEmitStockAlerts = async (items) => {
    try {
        if (!items || items.length === 0) return;
        const productIds = items.map(item => item.productId);
        const recipeIngredients = await prisma.productIngredient.findMany({
            where: { productId: { in: productIds } },
            select: { ingredientId: true }
        });
        const ingredientIds = recipeIngredients.map(ri => ri.ingredientId);
        if (ingredientIds.length === 0) return;

        // Lấy thông tin tồn kho hiện tại
        const ingredients = await prisma.ingredient.findMany({
            where: {
                id: { in: ingredientIds },
                deletedAt: null
            }
        });

        // Lọc nguyên liệu dưới định mức
        const alerts = ingredients.filter(ing => Number(ing.currentStock) < Number(ing.minStock));
        if (alerts.length > 0) {
            const io = getIO();
            io.emit('stock:lowAlert', alerts);
        }
    } catch (error) {
        console.error('Lỗi checkAndEmitStockAlerts:', error);
    }
};

/**
 * Helper khấu trừ kho nguyên liệu nguyên tử & bảo vệ tồn kho (Stock Guard) + Safety Gate cho mọi luồng hoàn tất đơn
 * @param {Object} tx - Prisma Transaction Context
 * @param {Array} orderItems - Danh sách món trong đơn hàng [{ productId, quantity }]
 */
export const deductStockForOrder = async (tx, orderItems) => {
    if (!orderItems || orderItems.length === 0) return;

    // 1. Gom nhóm (Aggregate) tổng định lượng cần dùng theo từng ingredientId cho toàn bộ đơn hàng
    const requiredIngredientMap = new Map();

    for (const item of orderItems) {
        const product = await tx.product.findUnique({
            where: { id: item.productId },
            include: {
                productIngredients: {
                    include: { ingredient: true }
                }
            }
        });

        if (!product || product.deletedAt) continue;

        // Runtime Safety Gate: Nếu sản phẩm đang ACTIVE / OUT_OF_STOCK nhưng chưa được cấu hình công thức
        if ((product.status === 'ACTIVE' || product.status === 'OUT_OF_STOCK') && product.productIngredients.length === 0) {
            throw {
                status: 400,
                message: `Sản phẩm "${product.name}" chưa được cấu hình công thức trừ kho. Vui lòng liên hệ Admin bổ sung công thức trước khi bán.`
            };
        }

        for (const pi of product.productIngredients) {
            const qtyNeeded = Number(pi.quantityUsed) * Number(item.quantity);
            const currentReq = requiredIngredientMap.get(pi.ingredientId) || {
                ingredientId: pi.ingredientId,
                name: pi.ingredient.name,
                unit: pi.ingredient.unit,
                currentStock: Number(pi.ingredient.currentStock),
                requiredQty: 0
            };

            currentReq.requiredQty += qtyNeeded;
            requiredIngredientMap.set(pi.ingredientId, currentReq);
        }
    }

    // 2. Kiểm tra tồn kho nguyên tử (Atomic Conditional Stock Guard Check)
    const shortageList = [];
    for (const [ingId, info] of requiredIngredientMap.entries()) {
        const ing = await tx.ingredient.findUnique({ where: { id: ingId } });
        const freshStock = ing ? Number(ing.currentStock) : info.currentStock;

        if (freshStock < info.requiredQty) {
            shortageList.push(`"${info.name}" (Cần: ${info.requiredQty}${info.unit}, Tồn kho: ${freshStock}${info.unit})`);
        }
    }

    if (shortageList.length > 0) {
        throw {
            status: 400,
            message: `Không đủ tồn kho nguyên liệu để hoàn tất đơn hàng: ${shortageList.join('; ')}.`
        };
    }

    // 3. Thực hiện decrement tồn kho nguyên tử trong cùng transaction
    for (const [ingId, info] of requiredIngredientMap.entries()) {
        await tx.ingredient.update({
            where: { id: ingId },
            data: {
                currentStock: {
                    decrement: info.requiredQty
                }
            }
        });
    }
};

