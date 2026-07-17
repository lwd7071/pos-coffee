import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import prisma from '../config/prisma.js';
import { ROLES } from '../utils/constants.js';

/**
 * Đăng ký tài khoản mới (Bootstrap Admin cho tài khoản đầu tiên)
 * @param {Object} data - { name, email, password, phone }
 */
export const register = async (data) => {
    const { name, email, password, phone } = data;

    // Kiểm tra email duy nhất
    const existingUser = await prisma.user.findUnique({
        where: { email }
    });

    if (existingUser) {
        throw { status: 400, message: 'Email đã được sử dụng.' };
    }

    // Mã hóa mật khẩu
    const passwordHash = await bcrypt.hash(password, 10);

    // Kiểm tra số lượng user hiện có để xác định vai trò
    const userCount = await prisma.user.count({
        where: { deletedAt: null }
    });

    // Xác định role cần gán
    const targetRoleName = userCount === 0 ? ROLES.ADMIN : ROLES.USER;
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
                description: targetRoleName === ROLES.ADMIN 
                    ? 'Quản trị viên toàn quyền hệ thống' 
                    : 'Khách hàng mua hàng trực tuyến'
            }
        });
    }

    // Tạo User mới và gán role tương ứng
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

    const { passwordHash: _, ...userWithoutPassword } = user;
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
        throw { status: 401, message: 'Email hoặc mật khẩu không chính xác.' };
    }

    // Kiểm tra mật khẩu
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
        throw { status: 401, message: 'Email hoặc mật khẩu không chính xác.' };
    }

    // Kiểm tra trạng thái tài khoản
    if (user.status !== 'ACTIVE') {
        throw { status: 403, message: 'Tài khoản của bạn đã bị khóa.' };
    }

    // Tạo Access Token
    const accessToken = jwt.sign(
        { userId: user.id },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '15m' }
    );

    // Tạo Refresh Token
    const refreshToken = jwt.sign(
        { userId: user.id },
        process.env.JWT_REFRESH_SECRET,
        { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
    );

    const { passwordHash: _, ...userWithoutPassword } = user;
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
export const refreshToken = async (token) => {
    try {
        const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
        
        // Tìm user và kiểm tra hoạt động
        const user = await prisma.user.findFirst({
            where: {
                id: decoded.userId,
                deletedAt: null
            }
        });

        if (!user) {
            throw { status: 401, message: 'Tài khoản không tồn tại hoặc đã bị xóa.' };
        }

        if (user.status !== 'ACTIVE') {
            throw { status: 403, message: 'Tài khoản của bạn đã bị khóa.' };
        }

        // Tạo Access Token mới
        const accessToken = jwt.sign(
            { userId: user.id },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '15m' }
        );

        return { accessToken };
    } catch (error) {
        // Nếu là error từ service (có status) → throw lại nguyên vẹn
        if (error.status) {
            throw error;
        }
        if (error.name === 'TokenExpiredError') {
            throw { status: 401, message: 'Refresh Token đã hết hạn, vui lòng đăng nhập lại.' };
        }
        throw { status: 401, message: 'Refresh Token không hợp lệ.' };
    }
};

/**
 * Đăng xuất tài khoản
 */
export const logout = async () => {
    // Với cơ chế JWT stateless, client chỉ cần tự xóa token ở phía client.
    // Trả về kết quả thành công.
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
        throw { status: 404, message: 'Người dùng không tồn tại hoặc đã bị khóa.' };
    }

    const { passwordHash: _, ...userWithoutPassword } = user;
    return {
        ...userWithoutPassword,
        roles: user.roles.map(ur => ur.role.name)
    };
};
