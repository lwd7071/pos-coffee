import { errorForStatus } from '../errors/AppError.js';
import bcrypt from 'bcrypt';
import prisma from '../config/prisma.js';
import { ROLES } from '../utils/constants.js';
import { getAuthSessionModule } from '../modules/authSession/runtime.js';

/**
 * Đăng ký tài khoản công khai mới cho khách hàng (role USER).
 * Mọi tài khoản đăng ký qua luồng công khai đều được gán role USER.
 * @param {Object} data - Dữ liệu đăng ký { name, email, password, phone }
 */
export const register = async (data) => {
    const { name, email, password, phone } = data;

    // Kiểm tra email duy nhất
    const existingUser = await prisma.user.findUnique({
        where: { email }
    });

    if (existingUser) {
        throw errorForStatus(400, 'Email đã được sử dụng.');
    }

    // Mã hóa mật khẩu
    const passwordHash = await bcrypt.hash(password, 10);

    // Đăng ký công khai chỉ được phép tạo tài khoản khách hàng
    const targetRoleName = ROLES.USER;
    let targetRole = await prisma.role.findUnique({
        where: { name: targetRoleName }
    });

    // Đề phòng trường hợp chưa seed DB
    if (!targetRole) {
        targetRole = await prisma.role.upsert({
            where: { name: targetRoleName },
            update: {},
            create: {
                name: targetRoleName,
                description: 'Khách hàng mua hàng trực tuyến'
            }
        });
    }

    // Tạo User mới và gán role USER
    const user = await prisma.user.create({
        data: {
            name,
            email,
            passwordHash,
            phone,
            roles: {
                create: {
                    roleId: targetRole.id
                }
            }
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
 * Xác thực email & password, tạo cặp Access/Refresh Token
 * @param {string} email 
 * @param {string} password 
 */
export const login = async (email, password) => {
    // Tìm user đang hoạt động và chưa bị xóa
    const user = await prisma.user.findFirst({
        where: {
            email,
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
        throw errorForStatus(401, 'Email hoặc mật khẩu không chính xác.');
    }

    // Kiểm tra mật khẩu
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
        throw errorForStatus(401, 'Email hoặc mật khẩu không chính xác.');
    }

    // Kiểm tra trạng thái tài khoản
    if (user.status !== 'ACTIVE') {
        throw errorForStatus(403, 'Tài khoản của bạn đã bị khóa.');
    }

    const { accessToken, refreshToken } = await getAuthSessionModule().issue(user.id);

    const userWithoutPassword = { ...user };
    delete userWithoutPassword.passwordHash;
    return {
        user: {
            ...userWithoutPassword,
            roles: user.roles.map(ur => ur.role.name)
        },
        accessToken,
        refreshToken
    };
};

/**
 * Tạo Access Token mới bằng Refresh Token
 * @param {string} token - Refresh Token
 */
export const refreshToken = async token => {
    const sessions = getAuthSessionModule();
    const rotation = await sessions.rotate(token);
    const user = await prisma.user.findFirst({
        where: { id: rotation.userId, deletedAt: null }
    });

    if (!user || user.status !== 'ACTIVE') {
        await sessions.revoke(rotation.refreshToken);
        throw errorForStatus(401, 'Tài khoản không tồn tại hoặc đã bị khóa.');
    }

    return rotation;
};

/**
 * Đăng xuất tài khoản
 */
export const logout = async refreshToken => {
    if (refreshToken) await getAuthSessionModule().revoke(refreshToken);
    return { message: 'Đăng xuất thành công.' };
};

/**
 * Lấy thông tin User hiện tại
 * @param {number} userId 
 */
export const getMe = async (userId) => {
    const user = await prisma.user.findFirst({
        where: {
            id: userId,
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
        throw errorForStatus(404, 'Người dùng không tồn tại hoặc đã bị khóa.');
    }

    const userWithoutPassword = { ...user };
    delete userWithoutPassword.passwordHash;
    return {
        ...userWithoutPassword,
        roles: user.roles.map(ur => ur.role.name)
    };
};
