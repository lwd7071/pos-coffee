import prisma from '../config/prisma.js';
import { getIO } from '../config/socket.js';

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
 * @param {Object} data - { tableName, status }
 */
export const createTable = async (data) => {
    const { tableName, status } = data;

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
        throw { status: 409, message: `Bàn ăn với tên "${tableName}" đã tồn tại.` };
    }

    const table = await prisma.table.create({
        data: {
            tableName: tableName.trim(),
            status: status || 'AVAILABLE'
        }
    });

    return table;
};

/**
 * Cập nhật thông tin bàn ăn
 * @param {number} id - Table ID
 * @param {Object} data - { tableName, status }
 */
export const updateTable = async (id, data) => {
    const { tableName, status } = data;

    const table = await prisma.table.findUnique({
        where: { id }
    });

    if (!table) {
        throw { status: 404, message: 'Bàn ăn không tồn tại.' };
    }

    if (tableName && tableName.trim().toLowerCase() !== table.tableName.toLowerCase()) {
        // Kiểm tra tên mới có trùng không
        const duplicateTable = await prisma.table.findFirst({
            where: {
                tableName: {
                    equals: tableName.trim(),
                    mode: 'insensitive'
                }
            }
        });

        if (duplicateTable) {
            throw { status: 409, message: `Bàn ăn với tên "${tableName}" đã tồn tại.` };
        }
    }

    const updatedTable = await prisma.table.update({
        where: { id },
        data: {
            ...(tableName && { tableName: tableName.trim() }),
            ...(status && { status })
        }
    });

    try {
        const io = getIO();
        io.emit('table:statusUpdated', updatedTable);
    } catch (e) {
        // Socket errors must not crash or rollback the core business transaction
    }

    return updatedTable;
};

/**
 * Cập nhật trạng thái bàn ăn
 * @param {number} id - Table ID
 * @param {string} status - AVAILABLE | OCCUPIED
 */
export const updateTableStatus = async (id, status) => {
    const table = await prisma.table.findUnique({
        where: { id }
    });

    if (!table) {
        throw { status: 404, message: 'Bàn ăn không tồn tại.' };
    }

    const updatedTable = await prisma.table.update({
        where: { id },
        data: { status }
    });

    try {
        const io = getIO();
        io.emit('table:statusUpdated', updatedTable);
    } catch (e) {
        // Socket errors must not crash or rollback the core business transaction
    }

    return updatedTable;
};

/**
 * Xóa bàn ăn (Chỉ cho phép xóa nếu bàn đang trống và không có đơn hàng chưa hoàn thành)
 * @param {number} id - Table ID
 */
export const deleteTable = async (id) => {
    const table = await prisma.table.findUnique({
        where: { id }
    });

    if (!table) {
        throw { status: 404, message: 'Bàn ăn không tồn tại.' };
    }

    // Không cho phép xóa bàn đang có khách (OCCUPIED)
    if (table.status === 'OCCUPIED') {
        throw { status: 400, message: 'Không thể xóa bàn ăn đang có khách (OCCUPIED).' };
    }

    // Kiểm tra xem có đơn hàng nào gán với bàn này đang ở trạng thái chưa hoàn thành
    const activeOrdersCount = await prisma.order.count({
        where: {
            tableId: id,
            status: {
                in: ['PENDING', 'PROCESSING']
            }
        }
    });

    if (activeOrdersCount > 0) {
        throw { status: 400, message: 'Không thể xóa bàn ăn này vì vẫn còn đơn hàng chưa hoàn thành gán với bàn.' };
    }

    await prisma.table.delete({
        where: { id }
    });

    return { id, message: 'Xóa bàn ăn thành công.' };
};
