import { errorForStatus } from '../errors/AppError.js';
import prisma from '../config/prisma.js';

/**
 * Lấy danh sách toàn bộ Roles
 */
export const getRoles = async () => {
    const roles = await prisma.role.findMany({
        include: {
            _count: {
                select: { users: true } // Đếm số user đang mang role này
            }
        },
        orderBy: { id: 'asc' }
    });

    return roles;
};

/**
 * Tạo Role mới
 * @param {Object} data - { name, description }
 */
export const createRole = async (data) => {
    // Kiểm tra tên role đã tồn tại chưa (case-insensitive)
    const existingRole = await prisma.role.findFirst({
        where: { name: data.name.toUpperCase() }
    });

    if (existingRole) {
        throw errorForStatus(409, `Role "${data.name}" đã tồn tại.`);
    }

    const role = await prisma.role.create({
        data: {
            name: data.name.toUpperCase(),
            description: data.description || null,
        }
    });

    return role;
};

/**
 * Cập nhật thông tin Role
 * @param {number} id - Role ID
 * @param {Object} data - { name?, description? }
 */
export const updateRole = async (id, data) => {
    // Kiểm tra role tồn tại
    const role = await prisma.role.findUnique({ where: { id } });

    if (!role) {
        throw errorForStatus(404, 'Role không tồn tại.');
    }

    // Nếu đổi tên, kiểm tra tên mới có trùng không
    if (data.name && data.name.toUpperCase() !== role.name) {
        const duplicateName = await prisma.role.findFirst({
            where: { name: data.name.toUpperCase() }
        });

        if (duplicateName) {
            throw errorForStatus(409, `Role "${data.name}" đã tồn tại.`);
        }
    }

    const updatedRole = await prisma.role.update({
        where: { id },
        data: {
            ...(data.name && { name: data.name.toUpperCase() }),
            ...(data.description !== undefined && { description: data.description }),
        }
    });

    return updatedRole;
};
