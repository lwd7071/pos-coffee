import prisma from '../config/prisma.js';

/**
 * Lấy danh sách toàn bộ mã giảm giá
 */
export const getCoupons = async () => {
    return await prisma.coupon.findMany({
        orderBy: { createdAt: 'desc' }
    });
};

/**
 * Tạo mã giảm giá mới
 * @param {Object} data - Dữ liệu coupon
 */
export const createCoupon = async (data) => {
    const { code, discountType, discountValue, minOrderValue, maxDiscount, usageLimit, startDate, endDate, active } = data;

    // Kiểm tra trùng mã code (case-insensitive)
    const existingCoupon = await prisma.coupon.findFirst({
        where: {
            code: {
                equals: code.trim(),
                mode: 'insensitive'
            }
        }
    });

    if (existingCoupon) {
        throw { status: 409, message: `Mã giảm giá "${code}" đã tồn tại.` };
    }

    const coupon = await prisma.coupon.create({
        data: {
            code: code.trim().toUpperCase(),
            discountType,
            discountValue,
            minOrderValue: minOrderValue || 0,
            maxDiscount: maxDiscount || null,
            usageLimit: usageLimit || 0,
            startDate: new Date(startDate),
            endDate: new Date(endDate),
            active: active !== undefined ? active : true
        }
    });

    return coupon;
};

/**
 * Cập nhật mã giảm giá
 * @param {number} id - Coupon ID
 * @param {Object} data - Dữ liệu cập nhật
 */
export const updateCoupon = async (id, data) => {
    const { code, discountType, discountValue, minOrderValue, maxDiscount, usageLimit, startDate, endDate, active } = data;

    const coupon = await prisma.coupon.findUnique({
        where: { id }
    });

    if (!coupon) {
        throw { status: 404, message: 'Mã giảm giá không tồn tại.' };
    }

    if (code && code.trim().toUpperCase() !== coupon.code) {
        // Kiểm tra trùng mã mới
        const duplicateCoupon = await prisma.coupon.findFirst({
            where: {
                code: {
                    equals: code.trim(),
                    mode: 'insensitive'
                }
            }
        });

        if (duplicateCoupon) {
            throw { status: 409, message: `Mã giảm giá "${code}" đã tồn tại.` };
        }
    }

    const updatedCoupon = await prisma.coupon.update({
        where: { id },
        data: {
            ...(code !== undefined && { code: code.trim().toUpperCase() }),
            ...(discountType !== undefined && { discountType }),
            ...(discountValue !== undefined && { discountValue }),
            ...(minOrderValue !== undefined && { minOrderValue }),
            ...(maxDiscount !== undefined && { maxDiscount }),
            ...(usageLimit !== undefined && { usageLimit }),
            ...(startDate !== undefined && { startDate: new Date(startDate) }),
            ...(endDate !== undefined && { endDate: new Date(endDate) }),
            ...(active !== undefined && { active })
        }
    });

    return updatedCoupon;
};

/**
 * Xóa mã giảm giá (Hard delete)
 * @param {number} id - Coupon ID
 */
export const deleteCoupon = async (id) => {
    const coupon = await prisma.coupon.findUnique({
        where: { id }
    });

    if (!coupon) {
        throw { status: 404, message: 'Mã giảm giá không tồn tại.' };
    }

    // Kiểm tra xem có đơn hàng PENDING/PROCESSING nào đang dùng coupon này
    const activeOrdersUsingCoupon = await prisma.order.count({
        where: {
            couponId: id,
            status: { in: ['PENDING', 'PROCESSING'] }
        }
    });

    if (activeOrdersUsingCoupon > 0) {
        throw {
            status: 400,
            message: 'Không thể xóa mã giảm giá này vì vẫn còn đơn hàng chưa hoàn thành đang sử dụng.'
        };
    }

    await prisma.coupon.delete({
        where: { id }
    });

    return { id, message: 'Xóa mã giảm giá thành công.' };
};

/**
 * Xác thực mã giảm giá và tính toán số tiền giảm
 * @param {string} code - Mã coupon
 * @param {number} userId - ID người dùng áp dụng mã
 * @param {number} orderSubtotal - Tổng tiền tạm tính trước khi giảm
 */
export const validateCoupon = async (code, userId, orderSubtotal) => {
    const coupon = await prisma.coupon.findFirst({
        where: {
            code: {
                equals: code.trim(),
                mode: 'insensitive'
            }
        }
    });

    if (!coupon) {
        throw { status: 404, message: 'Mã giảm giá không tồn tại.' };
    }

    if (!coupon.active) {
        throw { status: 400, message: 'Mã giảm giá đã ngưng hoạt động.' };
    }

    const now = new Date();
    if (now < new Date(coupon.startDate)) {
        throw { status: 400, message: 'Mã giảm giá chưa đến thời gian có hiệu lực.' };
    }

    if (now > new Date(coupon.endDate)) {
        throw { status: 400, message: 'Mã giảm giá đã hết hạn sử dụng.' };
    }

    if (Number(orderSubtotal) < Number(coupon.minOrderValue)) {
        throw { 
            status: 400, 
            message: `Giá trị đơn hàng chưa đạt mức tối thiểu ${Number(coupon.minOrderValue).toLocaleString('vi-VN')}đ để sử dụng mã này.` 
        };
    }

    // Kiểm tra tổng lượt dùng hệ thống
    if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
        throw { status: 400, message: 'Mã giảm giá đã hết lượt sử dụng trên hệ thống.' };
    }

    // Kiểm tra lượt dùng cá nhân (Mỗi người dùng tối đa 1 lần)
    if (userId) {
        const userUsage = await prisma.couponUsage.findFirst({
            where: {
                couponId: coupon.id,
                userId: parseInt(userId)
            }
        });

        if (userUsage) {
            throw { status: 400, message: 'Bạn đã sử dụng mã giảm giá này cho một đơn hàng trước đó.' };
        }
    }

    // Tính toán số tiền giảm
    let discountAmount = 0;
    const value = Number(coupon.discountValue);
    const subtotal = Number(orderSubtotal);

    if (coupon.discountType === 'FIXED') {
        discountAmount = value;
    } else if (coupon.discountType === 'PERCENTAGE') {
        discountAmount = subtotal * (value / 100);
        if (coupon.maxDiscount !== null) {
            discountAmount = Math.min(discountAmount, Number(coupon.maxDiscount));
        }
    }

    // Đảm bảo số tiền giảm không âm và không lớn hơn tổng tạm tính của đơn
    discountAmount = Math.max(0, Math.min(discountAmount, subtotal));

    return {
        coupon,
        discountAmount
    };
};
