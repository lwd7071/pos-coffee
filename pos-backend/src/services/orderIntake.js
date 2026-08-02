import { errorForStatus } from '../errors/AppError.js';
import prisma from '../config/prisma.js';
import { generateOrderCode } from '../utils/orderCode.js';
import { getRealtimeDelivery } from '../modules/realtimeDelivery/runtime.js';
import { resolveOrderFulfillment } from '../domain/orderFulfillment.js';

/**
 * Tạo đơn hàng mới (Hỗ trợ cả đơn tại quầy IN_STORE và đơn trực tuyến ONLINE).
 * - Nhân viên (STAFF) / Quản trị viên (ADMIN): Tạo đơn tại quầy (IN_STORE), staffId được ghi nhận là ID người tạo đơn, customerId có thể là ID khách hàng thành viên hoặc null (khách vãng lai).
 * - Khách hàng (role USER): Tạo đơn hàng trực tuyến (ONLINE), customerId tự động gán bằng userId của chính khách hàng.
 * @param {Object} currentUser - Người dùng đã xác thực { id: number, roles: string[] }
 * @param {Object} orderData - Dữ liệu đơn hàng gửi lên từ client
 */
export const create = async (currentUser, orderData) => {
    const { orderType, couponCode, paymentMethod, paymentAccountId, items } = orderData;
    const {
        customerId: userId,
        staffId,
        fulfillmentType,
        tableId,
        addressId
    } = resolveOrderFulfillment(currentUser, orderData);

    // 0. Validate tổ hợp orderType + paymentMethod hợp lệ
    const validPaymentMethods = {
        'IN_STORE': ['CASH', 'BANKING', 'MOMO', 'VNPAY'],
        'ONLINE': ['CASH', 'BANKING', 'MOMO', 'VNPAY'] // CASH = COD, BANKING = static bank transfer
    };

    if (!validPaymentMethods[orderType]?.includes(paymentMethod)) {
        throw errorForStatus(400, `Phương thức thanh toán "${paymentMethod}" không hợp lệ cho loại đơn hàng "${orderType}".`);
    }

    // 1. Kiểm tra tính hợp lệ của từng sản phẩm và lấy giá thực tế từ DB
    const productIds = items.map(item => item.productId);
    const products = await prisma.product.findMany({
        where: { id: { in: productIds } }
    });

    if (products.length !== productIds.length) {
        throw errorForStatus(400, 'Có sản phẩm trong danh sách không tồn tại.');
    }

    // Kiểm tra xem có sản phẩm nào không ở trạng thái ACTIVE
    const inactiveProducts = products.filter(p => p.status !== 'ACTIVE');
    if (inactiveProducts.length > 0) {
        throw errorForStatus(400, `Sản phẩm "${inactiveProducts[0].name}" đã ngưng hoạt động hoặc hết hàng.`);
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

            if (!couponRecord) throw errorForStatus(404, 'Mã giảm giá không tồn tại.');
            if (!couponRecord.active) throw errorForStatus(400, 'Mã giảm giá đã ngưng hoạt động.');

            const now = new Date();
            if (now < new Date(couponRecord.startDate)) throw errorForStatus(400, 'Mã giảm giá chưa đến thời gian có hiệu lực.');
            if (now > new Date(couponRecord.endDate)) throw errorForStatus(400, 'Mã giảm giá đã hết hạn sử dụng.');

            if (Number(subtotal) < Number(couponRecord.minOrderValue)) {
                throw errorForStatus(400, `Giá trị đơn hàng chưa đạt mức tối thiểu ${Number(couponRecord.minOrderValue).toLocaleString('vi-VN')}đ để sử dụng mã này.`);
            }

            if (couponRecord.usageLimit > 0 && couponRecord.usedCount >= couponRecord.usageLimit) {
                throw errorForStatus(400, 'Mã giảm giá đã hết lượt sử dụng trên hệ thống.');
            }

            if (userId) {
                const userUsage = await tx.couponUsage.findFirst({
                    where: { couponId: couponRecord.id, userId: parseInt(userId) }
                });
                if (userUsage) throw errorForStatus(400, 'Bạn đã sử dụng mã giảm giá này cho một đơn hàng trước đó.');
            }

            // Claim one global usage atomically. A failed Order rolls this increment back with the transaction.
            const claimedCoupon = await tx.coupon.updateMany({
                where: {
                    id: couponRecord.id,
                    active: true,
                    startDate: { lte: now },
                    endDate: { gte: now },
                    OR: [
                        { usageLimit: 0 },
                        { usedCount: { lt: couponRecord.usageLimit } }
                    ]
                },
                data: { usedCount: { increment: 1 } }
            });

            if (claimedCoupon.count === 0) {
                throw errorForStatus(409, 'Mã giảm giá vừa hết lượt sử dụng. Vui lòng chọn mã khác.');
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
                throw errorForStatus(400, 'Đơn hàng tại quầy không được gán địa chỉ giao hàng.');
            }
            if (tableId) {
                const table = await tx.table.findUnique({ where: { id: tableId } });
                if (!table) throw errorForStatus(404, 'Bàn ăn không tồn tại.');

                // [ATOMIC TABLE OCCUPANCY GUARD - SPRINT 11 FIX]
                // Atomic conditional update to prevent race conditions when 2 concurrent orders select the same table.
                // Applies to tables currently in status 'AVAILABLE' or 'RESERVED'.
                const updatedTable = await tx.table.updateMany({
                    where: {
                        id: tableId,
                        status: { in: ['AVAILABLE', 'RESERVED'] }
                    },
                    data: { status: 'OCCUPIED' }
                });

                if (updatedTable.count === 0) {
                    throw errorForStatus(400, 'Bàn ăn hiện đang có khách hoặc không thể chọn. Vui lòng chọn bàn khác.');
                }
            }
        } else if (orderType === 'ONLINE') {
            if (tableId) {
                throw errorForStatus(400, 'Đơn hàng trực tuyến không được gán bàn ăn.');
            }
            if (fulfillmentType === 'DELIVERY') {
                const address = await tx.address.findFirst({
                    where: { id: addressId, userId }
                });
                if (!address) {
                    throw errorForStatus(400, 'Địa chỉ giao hàng không hợp lệ hoặc không phải của bạn.');
                }
            }
        }

        // Tạo Order
        const order = await tx.order.create({
            data: {
                orderCode,
                customerId: userId || null,
                orderType,
                fulfillmentType,
                status: 'PENDING',
                subtotal,
                discountAmount,
                total,
                couponId: coupon ? coupon.id : null,
                staffId: staffId || null,
                tableId: orderType === 'IN_STORE' ? tableId : null,
                addressId: fulfillmentType === 'DELIVERY' ? addressId : null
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

        let selectedPaymentAccount = null;
        if (paymentMethod === 'CASH') {
            if (paymentAccountId !== undefined && paymentAccountId !== null) {
                throw errorForStatus(400, 'Thanh toán CASH không được gắn tài khoản QR.');
            }
        } else {
            selectedPaymentAccount = await tx.paymentAccount.findUnique({ where: { id: paymentAccountId } });
            if (!selectedPaymentAccount || !selectedPaymentAccount.isActive || !selectedPaymentAccount.qrImageUrl) {
                throw errorForStatus(400, 'Tài khoản nhận tiền không tồn tại, chưa active hoặc chưa có QR.');
            }
            if (selectedPaymentAccount.type !== paymentMethod) {
                throw errorForStatus(400, 'Tài khoản nhận tiền không khớp phương thức thanh toán đã chọn.');
            }
        }

        // Tạo bản ghi Payment ở trạng thái PENDING
        const payment = await tx.payment.create({
            data: {
                orderId: order.id,
                paymentAccountId: selectedPaymentAccount?.id || null,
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
    }, { maxWait: 10000, timeout: 20000 });

    // Phát socket realtime báo có đơn hàng mới (bọc try-catch phòng khi test chạy độc lập không bật socket)
    try {
        const realtime = getRealtimeDelivery();
        realtime.orderCreated(newOrder);

        // Phát thêm trạng thái bàn ăn nếu có gán bàn
        if (tableId) {
            const updatedTable = await prisma.table.findUnique({ where: { id: tableId } });
            if (updatedTable) {
                realtime.tableStatusUpdated(updatedTable);
            }
        }

        // Nếu là đơn tại quầy thanh toán tiền mặt thì đã trừ kho ngay trong transaction
        if (orderType === 'IN_STORE' && paymentMethod === 'CASH') {
            await checkAndEmitStockAlerts(items);
        }
    } catch {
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
export const transition = async (id, status, updatedByUserId) => {
    const order = await prisma.order.findUnique({
        where: { id },
        include: { orderItems: true, payments: true }
    });

    if (!order) {
        throw errorForStatus(404, 'Đơn hàng không tồn tại.');
    }

    // Final-state retries are idempotent; attempts to leave a final state remain invalid.
    if (order.status === 'COMPLETED') {
        if (status === 'COMPLETED') return order;
        throw errorForStatus(400, 'Đơn hàng đã hoàn thành, không thể thay đổi trạng thái.');
    }

    if (order.status === 'CANCELLED') {
        if (status === 'CANCELLED') return order;
        throw errorForStatus(400, 'Đơn hàng đã bị hủy, không thể thay đổi trạng thái.');
    }

    const validTransitions = {
        PENDING: ['PROCESSING', 'CANCELLED', 'COMPLETED'],
        PROCESSING: ['COMPLETED', 'CANCELLED']
    };

    if (!validTransitions[order.status]?.includes(status)) {
        throw errorForStatus(400, `Không thể chuyển đổi trạng thái đơn hàng từ ${order.status} sang ${status}.`);
    }

    const transition = await prisma.$transaction(async (tx) => {
        // This conditional write is the single winner claim for every downstream side effect.
        const claimed = await tx.order.updateMany({
            where: { id, status: order.status },
            data: { status }
        });

        if (claimed.count === 0) {
            const current = await tx.order.findUnique({
                where: { id },
                include: { orderItems: true, payments: true }
            });

            if (current?.status === status && ['COMPLETED', 'CANCELLED'].includes(status)) {
                return { order: current, applied: false };
            }

            throw errorForStatus(409, 'Trạng thái đơn hàng vừa được thay đổi bởi một yêu cầu khác. Vui lòng tải lại dữ liệu.');
        }

        await tx.orderStatusHistory.create({
            data: {
                orderId: id,
                oldStatus: order.status,
                newStatus: status,
                updatedBy: updatedByUserId
            }
        });

        if (status === 'COMPLETED') {
            const pendingPayment = order.payments.find(payment => payment.status === 'PENDING');
            if (pendingPayment) {
                await tx.payment.updateMany({
                    where: { id: pendingPayment.id, status: 'PENDING' },
                    data: { status: 'COMPLETED', paidAt: new Date() }
                });
            }

            const activePayment = pendingPayment || order.payments[0];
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

            if (order.orderItems) {
                await deductStockForOrder(tx, order.orderItems);
            }
        } else if (status === 'CANCELLED') {
            if (order.tableId) {
                await tx.table.updateMany({
                    where: { id: order.tableId, status: 'OCCUPIED' },
                    data: { status: 'AVAILABLE' }
                });
            }

            const pendingPayment = order.payments.find(payment => payment.status === 'PENDING');
            if (pendingPayment) {
                await tx.payment.updateMany({
                    where: { id: pendingPayment.id, status: 'PENDING' },
                    data: { status: 'FAILED' }
                });
            }

            if (order.couponId && order.customerId) {
                const releasedUsage = await tx.couponUsage.deleteMany({
                    where: {
                        couponId: order.couponId,
                        userId: order.customerId,
                        orderId: order.id
                    }
                });

                if (releasedUsage.count > 0) {
                    await tx.coupon.updateMany({
                        where: { id: order.couponId, usedCount: { gt: 0 } },
                        data: { usedCount: { decrement: 1 } }
                    });
                }
            }
        }

        const current = await tx.order.findUnique({
            where: { id },
            include: { orderItems: true, payments: true }
        });
        return { order: current || { ...order, status }, applied: true };
    });

    if (!transition.applied) {
        return transition.order;
    }

    try {
        const realtime = getRealtimeDelivery();
        realtime.orderStatusUpdated(transition.order);

        if (order.tableId && status === 'CANCELLED') {
            const updatedTable = await prisma.table.findUnique({ where: { id: order.tableId } });
            if (updatedTable) {
                realtime.tableStatusUpdated(updatedTable);
            }
        }

        if (status === 'COMPLETED') {
            await checkAndEmitStockAlerts(order.orderItems || []);
        }
    } catch {
        // Socket errors must not crash or rollback the core business transaction
    }

    return transition.order;
};
/**
 * Kiểm tra các nguyên liệu bị ảnh hưởng bởi danh sách items,
 * nếu rơi xuống dưới minStock thì phát sự kiện stock:lowAlert.
 * @param {Array} items - Mảng các order items
 */
const checkAndEmitStockAlerts = async (items) => {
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
            const realtime = getRealtimeDelivery();
            realtime.stockLow(alerts);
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
const deductStockForOrder = async (tx, orderItems) => {
    if (!orderItems || orderItems.length === 0) return;

    // 1. Bulk-load every recipe once, then aggregate ingredient demand in memory.
    const productIds = [...new Set(orderItems.map(item => item.productId))];
    const products = await tx.product.findMany({
        where: { id: { in: productIds } },
        include: {
            productIngredients: {
                include: { ingredient: true }
            }
        }
    });
    const productsById = new Map(products.map(product => [product.id, product]));

    // 2. Gom nhóm (Aggregate) tổng định lượng cần dùng theo từng ingredientId cho toàn bộ đơn hàng
    const requiredIngredientMap = new Map();

    for (const item of orderItems) {
        const product = productsById.get(item.productId);

        if (!product || product.deletedAt) continue;

        // Runtime Safety Gate: Nếu sản phẩm đang ACTIVE / OUT_OF_STOCK nhưng chưa được cấu hình công thức
        if ((product.status === 'ACTIVE' || product.status === 'OUT_OF_STOCK') && product.productIngredients.length === 0) {
            throw errorForStatus(400, `Sản phẩm "${product.name}" chưa được cấu hình công thức trừ kho. Vui lòng liên hệ Admin bổ sung công thức trước khi bán.`);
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

    // 3. Thực hiện trừ kho có điều kiện nguyên tử (Atomic Conditional Stock Guard Update)
    for (const [ingId, info] of requiredIngredientMap.entries()) {
        const result = await tx.ingredient.updateMany({
            where: {
                id: ingId,
                currentStock: { gte: info.requiredQty }
            },
            data: {
                currentStock: {
                    decrement: info.requiredQty
                }
            }
        });

        if (result.count === 0) {
            // Re-fetch fresh stock info for detailed error response
            const ing = await tx.ingredient.findUnique({ where: { id: ingId } });
            const freshStock = ing ? Number(ing.currentStock) : info.currentStock;
            throw errorForStatus(400, `Không đủ tồn kho nguyên liệu để hoàn tất đơn hàng: "${info.name}" (Cần: ${info.requiredQty}${info.unit}, Tồn kho: ${freshStock}${info.unit}).`);
        }
    }
};
