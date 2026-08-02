import { errorForStatus } from '../errors/AppError.js';
import { getAuthSessionModule } from '../modules/authSession/runtime.js';
import bcrypt from 'bcrypt';
import prisma from '../config/prisma.js';

/**
 * Lấy danh sách Users (có phân trang, tìm kiếm)
 * @param {Object} filters - Bộ lọc { name, email, phone, status, search }
 * @param {Object} pagination - Phân trang { skip, limit }
 */
export const getUsers = async (filters = {}, pagination = {}) => {
    const { name, email, phone, status, search } = filters;
    const { skip, limit } = pagination;

    const where = {
        deletedAt: null, // Chỉ lấy những user chưa bị soft-delete
    };

    if (status) {
        where.status = status;
    }

    if (search) {
        where.OR = [
            { name: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
            { phone: { contains: search } },
        ];
    } else {
        if (name) where.name = { contains: name, mode: 'insensitive' };
        if (email) where.email = { contains: email, mode: 'insensitive' };
        if (phone) where.phone = { contains: phone };
    }

    const [users, total] = await prisma.$transaction([
        prisma.user.findMany({
            where,
            skip,
            take: limit,
            include: {
                roles: {
                    include: {
                        role: true
                    }
                }
            },
            orderBy: { createdAt: 'desc' }
        }),
        prisma.user.count({ where })
    ]);

    const formattedUsers = users.map(user => {
        const userWithoutPassword = { ...user };
        delete userWithoutPassword.passwordHash;
        return {
            ...userWithoutPassword,
            roles: user.roles.map(ur => ur.role.name)
        };
    });

    return { users: formattedUsers, total };
};

/**
 * Lấy chi tiết User kèm roles theo ID
 * @param {number} id 
 */
export const getUserById = async (id) => {
    const user = await prisma.user.findFirst({
        where: {
            id,
            deletedAt: null
        },
        include: {
            roles: {
                include: {
                    role: true
                }
            }
        }
    });

    if (!user) {
        throw errorForStatus(404, 'Người dùng không tồn tại hoặc đã bị xóa.');
    }

    const userWithoutPassword = { ...user };
    delete userWithoutPassword.passwordHash;
    return {
        ...userWithoutPassword,
        roles: user.roles.map(ur => ur.role.name)
    };
};

/**
 * Tạo User mới (mã hóa mật khẩu, gán role)
 * @param {Object} data - { name, email, password, phone, roleIds }
 */
export const createUser = async (data) => {
    const { name, email, password, phone, roleIds } = data;

    // Kiểm tra email duy nhất
    const existingUser = await prisma.user.findUnique({
        where: { email }
    });

    if (existingUser) {
        throw errorForStatus(400, 'Email đã được sử dụng.');
    }

    const passwordHash = await bcrypt.hash(password, 10);

    // Nếu có truyền roleIds, kiểm tra xem các role đó có tồn tại không
    if (roleIds && roleIds.length > 0) {
        const rolesCount = await prisma.role.count({
            where: { id: { in: roleIds } }
        });
        if (rolesCount !== roleIds.length) {
            throw errorForStatus(400, 'Một hoặc nhiều Role ID không hợp lệ.');
        }
    }

    // Tạo user và các bản ghi trong user_roles
    const user = await prisma.user.create({
        data: {
            name,
            email,
            passwordHash,
            phone,
            roles: roleIds && roleIds.length > 0 ? {
                create: roleIds.map(id => ({
                    role: { connect: { id } }
                }))
            } : undefined
        },
        include: {
            roles: {
                include: {
                    role: true
                }
            }
        }
    });

    const userWithoutPassword = { ...user };
    delete userWithoutPassword.passwordHash;
    return {
        ...userWithoutPassword,
        roles: user.roles.map(ur => ur.role.name)
    };
};

/**
 * Cập nhật thông tin cơ bản của User
 * @param {number} id 
 * @param {Object} data - { name, email, phone, status }
 */
export const updateUser = async (id, data) => {
    const { name, email, password, phone, status } = data;

    const user = await prisma.user.findFirst({
        where: { id, deletedAt: null }
    });

    if (!user) {
        throw errorForStatus(404, 'Người dùng không tồn tại hoặc đã bị xóa.');
    }

    if (email && email !== user.email) {
        const existingEmail = await prisma.user.findUnique({
            where: { email }
        });
        if (existingEmail) {
            throw errorForStatus(400, 'Email đã được sử dụng.');
        }
    }

    const passwordHash = password ? await bcrypt.hash(password, 10) : undefined;
    if (status === 'INACTIVE' || password) {
        await getAuthSessionModule().revokeAllForUser(id);
    }

    const updatedUser = await prisma.user.update({
        where: { id },
        data: {
            ...(name && { name }),
            ...(email && { email }),
            ...(passwordHash && { passwordHash }),
            ...(phone !== undefined && { phone }),
            ...(status && { status })
        },
        include: {
            roles: {
                include: {
                    role: true
                }
            }
        }
    });

    const userWithoutPassword = { ...updatedUser };
    delete userWithoutPassword.passwordHash;
    return {
        ...userWithoutPassword,
        roles: updatedUser.roles.map(ur => ur.role.name)
    };
};

/**
 * Soft delete User (INACTIVE + cập nhật deletedAt)
 * @param {number} id 
 */
export const deleteUser = async (id) => {
    const user = await prisma.user.findFirst({
        where: { id, deletedAt: null }
    });

    if (!user) {
        throw errorForStatus(404, 'Người dùng không tồn tại hoặc đã bị xóa.');
    }

    await getAuthSessionModule().revokeAllForUser(id);

    const deletedUser = await prisma.user.update({
        where: { id },
        data: {
            deletedAt: new Date(),
            status: 'INACTIVE'
        }
    });

    return { id: deletedUser.id, message: 'Xóa người dùng thành công.' };
};

/**
 * Gán lại danh sách Roles cho User
 * @param {number} id 
 * @param {Array<number>} roleIds 
 */
export const assignRoles = async (id, roleIds) => {
    const user = await prisma.user.findFirst({
        where: { id, deletedAt: null }
    });

    if (!user) {
        throw errorForStatus(404, 'Người dùng không tồn tại hoặc đã bị xóa.');
    }

    const roles = await prisma.role.findMany({
        where: { id: { in: roleIds } }
    });

    if (roles.length !== roleIds.length) {
        throw errorForStatus(400, 'Một hoặc nhiều Role ID không hợp lệ.');
    }

    // Xóa hết role cũ và gán role mới trong 1 transaction
    await prisma.$transaction([
        prisma.userRole.deleteMany({
            where: { userId: id }
        }),
        prisma.userRole.createMany({
            data: roleIds.map(roleId => ({
                userId: id,
                roleId
            }))
        })
    ]);

    const updatedUser = await prisma.user.findUnique({
        where: { id },
        include: {
            roles: {
                include: {
                    role: true
                }
            }
        }
    });

    const userWithoutPassword = { ...updatedUser };
    delete userWithoutPassword.passwordHash;
    return {
        ...userWithoutPassword,
        roles: updatedUser.roles.map(ur => ur.role.name)
    };
};
