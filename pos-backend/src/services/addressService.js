import prisma from '../config/prisma.js';

/**
 * Lấy danh sách địa chỉ của người dùng cụ thể
 * @param {number} userId - User ID
 */
export const getAddresses = async (userId) => {
    return await prisma.address.findMany({
        where: { userId },
        orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }]
    });
};

/**
 * Thêm địa chỉ mới
 * @param {number} userId - User ID
 * @param {Object} data - Dữ liệu địa chỉ
 */
export const createAddress = async (userId, data) => {
    const { receiverName, receiverPhone, province, district, ward, addressDetail, isDefault } = data;

    // Kiểm tra xem user đã có địa chỉ nào chưa. Nếu chưa, địa chỉ đầu tiên mặc định sẽ là default.
    const addressCount = await prisma.address.count({
        where: { userId }
    });

    const shouldBeDefault = addressCount === 0 ? true : (isDefault || false);

    const address = await prisma.$transaction(async (tx) => {
        if (shouldBeDefault) {
            // Đặt tất cả địa chỉ cũ thành false
            await tx.address.updateMany({
                where: { userId },
                data: { isDefault: false }
            });
        }

        return await tx.address.create({
            data: {
                userId,
                receiverName: receiverName.trim(),
                receiverPhone: receiverPhone.trim(),
                province: province.trim(),
                district: district.trim(),
                ward: ward.trim(),
                addressDetail: addressDetail.trim(),
                isDefault: shouldBeDefault
            }
        });
    });

    return address;
};

/**
 * Cập nhật thông tin địa chỉ
 * @param {number} id - Address ID
 * @param {number} userId - User ID
 * @param {Object} data - Dữ liệu cập nhật
 */
export const updateAddress = async (id, userId, data) => {
    const { receiverName, receiverPhone, province, district, ward, addressDetail, isDefault } = data;

    const address = await prisma.address.findFirst({
        where: { id, userId }
    });

    if (!address) {
        throw { status: 404, message: 'Địa chỉ không tồn tại hoặc không thuộc quyền sở hữu của bạn.' };
    }

    // Nếu muốn đổi từ mặc định -> không mặc định, kiểm tra xem có địa chỉ khác không.
    // Nếu đây là địa chỉ duy nhất, bắt buộc phải là mặc định.
    let shouldBeDefault = isDefault;
    if (isDefault === false && address.isDefault) {
        const addressCount = await prisma.address.count({
            where: { userId }
        });
        if (addressCount === 1) {
            shouldBeDefault = true; // Bắt buộc giữ làm mặc định
        }
    }

    return await prisma.$transaction(async (tx) => {
        if (shouldBeDefault) {
            await tx.address.updateMany({
                where: { userId },
                data: { isDefault: false }
            });
        }

        return await tx.address.update({
            where: { id },
            data: {
                ...(receiverName && { receiverName: receiverName.trim() }),
                ...(receiverPhone && { receiverPhone: receiverPhone.trim() }),
                ...(province && { province: province.trim() }),
                ...(district && { district: district.trim() }),
                ...(ward && { ward: ward.trim() }),
                ...(addressDetail && { addressDetail: addressDetail.trim() }),
                ...(isDefault !== undefined && { isDefault: shouldBeDefault })
            }
        });
    });
};

/**
 * Đặt địa chỉ làm mặc định
 * @param {number} id - Address ID
 * @param {number} userId - User ID
 */
export const setDefaultAddress = async (id, userId) => {
    const address = await prisma.address.findFirst({
        where: { id, userId }
    });

    if (!address) {
        throw { status: 404, message: 'Địa chỉ không tồn tại hoặc không thuộc quyền sở hữu của bạn.' };
    }

    return await prisma.$transaction(async (tx) => {
        await tx.address.updateMany({
            where: { userId },
            data: { isDefault: false }
        });

        return await tx.address.update({
            where: { id },
            data: { isDefault: true }
        });
    });
};

/**
 * Xóa địa chỉ (Chặn xóa địa chỉ mặc định nếu vẫn còn các địa chỉ khác)
 * @param {number} id - Address ID
 * @param {number} userId - User ID
 */
export const deleteAddress = async (id, userId) => {
    const address = await prisma.address.findFirst({
        where: { id, userId }
    });

    if (!address) {
        throw { status: 404, message: 'Địa chỉ không tồn tại hoặc không thuộc quyền sở hữu của bạn.' };
    }

    // Nếu địa chỉ cần xóa đang là mặc định, kiểm tra xem có địa chỉ nào khác không
    if (address.isDefault) {
        const otherAddressesCount = await prisma.address.count({
            where: {
                userId,
                id: { not: id }
            }
        });

        if (otherAddressesCount > 0) {
            throw { 
                status: 400, 
                message: 'Vui lòng đặt một địa chỉ khác làm mặc định trước khi xóa địa chỉ mặc định hiện tại.' 
            };
        }
    }

    await prisma.address.delete({
        where: { id }
    });

    return { id, message: 'Xóa địa chỉ thành công.' };
};
