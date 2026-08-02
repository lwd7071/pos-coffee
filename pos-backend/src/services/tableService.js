import { errorForStatus } from '../errors/AppError.js';
import prisma from '../config/prisma.js';
import { getRealtimeDelivery } from '../modules/realtimeDelivery/runtime.js';

/**
 * Lấy danh sách toàn bộ bàn ăn
 */
export const getTables = async () => {
    return await prisma.table.findMany({
        orderBy: { id: 'asc' }
    });
};

/**
 * Tạo bàn ăn mới
 * @param {Object} data - { tableName, zone, capacity, status }
 */
export const createTable = async (data) => {
    const { tableName, zone, capacity, status } = data;

    // Kiểm tra trùng tên bàn (không phân biệt chữ hoa thường)
    const existingTable = await prisma.table.findFirst({
        where: {
            tableName: {
                equals: tableName.trim(),
                mode: 'insensitive'
            }
        }
    });

    if (existingTable) {
        throw errorForStatus(409, `Bàn ăn với tên "${tableName}" đã tồn tại.`);
    }

    const table = await prisma.table.create({
        data: {
            tableName: tableName.trim(),
            zone: zone && zone.trim() ? zone.trim() : 'Khu vực chính',
            capacity: capacity ? parseInt(capacity) : 4,
            status: status || 'AVAILABLE'
        }
    });

    return table;
};

/**
 * Cập nhật thông tin bàn ăn
 * @param {number} id - Table ID
 * @param {Object} data - { tableName, zone, capacity, status }
 */
export const updateTable = async (id, data) => {
    const { tableName, zone, capacity, status } = data;

    const table = await prisma.table.findUnique({
        where: { id }
    });

    if (!table) {
        throw errorForStatus(404, 'Bàn ăn không tồn tại.');
    }

    if (tableName && tableName.trim().toLowerCase() !== table.tableName.toLowerCase()) {
        // Kiểm tra tên mới có trùng không (loại trừ chính nó)
        const duplicateTable = await prisma.table.findFirst({
            where: {
                tableName: {
                    equals: tableName.trim(),
                    mode: 'insensitive'
                },
                id: { not: id }
            }
        });

        if (duplicateTable) {
            throw errorForStatus(409, `Bàn ăn với tên "${tableName}" đã tồn tại.`);
        }
    }

    const updatedTable = await prisma.table.update({
        where: { id },
        data: {
            ...(tableName && { tableName: tableName.trim() }),
            ...(zone !== undefined && { zone: zone && zone.trim() ? zone.trim() : 'Khu vực chính' }),
            ...(capacity !== undefined && { capacity: parseInt(capacity) }),
            ...(status && { status })
        }
    });

    try {
        getRealtimeDelivery().tableStatusUpdated(updatedTable);
    } catch {
        // Socket errors must not crash or rollback the core business transaction
    }

    return updatedTable;
};

/**
 * Cập nhật trạng thái bàn ăn
 * @param {number} id - Table ID
 * @param {string} status - AVAILABLE | OCCUPIED | RESERVED
 */
export const updateTableStatus = async (id, status) => {
    const table = await prisma.table.findUnique({ where: { id } });

    if (!table) {
        throw errorForStatus(404, 'Bàn ăn không tồn tại.');
    }

    if (table.status === status) {
        return table;
    }

    const claimed = await prisma.table.updateMany({
        where: { id, status: table.status },
        data: { status }
    });

    if (claimed.count === 0) {
        const current = await prisma.table.findUnique({ where: { id } });
        if (current?.status === status) return current;
        throw errorForStatus(409, 'Trạng thái bàn vừa được thay đổi bởi một yêu cầu khác. Vui lòng tải lại dữ liệu.');
    }

    const updatedTable = await prisma.table.findUnique({ where: { id } });

    try {
        getRealtimeDelivery().tableStatusUpdated(updatedTable);
    } catch {
        // Socket errors must not crash or rollback the core business transaction
    }

    return updatedTable;
};
/**
 * Xóa bàn ăn (Chỉ cho phép xóa nếu bàn đang trống và không có đơn hàng chưa hoàn thành)
 * @param {number} id - Table ID
 */
export const deleteTable = async (id) => {
    const table = await prisma.table.findUnique({ where: { id } });

    if (!table) {
        throw errorForStatus(404, 'Bàn ăn không tồn tại.');
    }

    if (table.status === 'OCCUPIED') {
        throw errorForStatus(400, 'Không thể xóa bàn ăn đang có khách (OCCUPIED).');
    }

    if (table.status === 'RESERVED') {
        throw errorForStatus(400, 'Không thể xóa bàn ăn đang được đặt trước (RESERVED).');
    }

    const deleted = await prisma.table.deleteMany({
        where: {
            id,
            status: 'AVAILABLE',
            orders: {
                none: { status: { in: ['PENDING', 'PROCESSING'] } }
            }
        }
    });

    if (deleted.count === 0) {
        const current = await prisma.table.findUnique({ where: { id } });
        if (!current) {
            throw errorForStatus(404, 'Bàn ăn không tồn tại.');
        }
        if (current.status === 'OCCUPIED') {
            throw errorForStatus(400, 'Không thể xóa bàn ăn đang có khách (OCCUPIED).');
        }
        if (current.status === 'RESERVED') {
            throw errorForStatus(400, 'Không thể xóa bàn ăn đang được đặt trước (RESERVED).');
        }
        throw errorForStatus(409, 'Không thể xóa bàn vì vẫn còn đơn hàng đang hoạt động hoặc dữ liệu vừa thay đổi.');
    }

    return { id, message: 'Xóa bàn ăn thành công.' };
};
