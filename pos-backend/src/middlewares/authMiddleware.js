import jwt from 'jsonwebtoken';
import prisma from '../config/prisma.js';
import { errorResponse } from '../utils/response.js';
import { HTTP_STATUS } from '../utils/constants.js';

/**
 * Middleware xác thực người dùng qua JWT (Access Token)
 */
export const protect = async (req, res, next) => {
    try {
        let token;

        // Lấy token từ Header Authorization (Bearer <token>)
        if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
            token = req.headers.authorization.split(' ')[1];
        }

        // Nếu không có token
        if (!token) {
            return errorResponse(
                res,
                'Vui lòng đăng nhập để thực hiện hành động này.',
                HTTP_STATUS.UNAUTHORIZED
            );
        }

        // Giải mã và xác thực token
        let decoded;
        try {
            decoded = jwt.verify(token, process.env.JWT_SECRET);
        } catch (err) {
            if (err.name === 'TokenExpiredError') {
                return errorResponse(
                    res,
                    'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.',
                    HTTP_STATUS.UNAUTHORIZED
                );
            }
            return errorResponse(
                res,
                'Mã xác thực không hợp lệ.',
                HTTP_STATUS.UNAUTHORIZED
            );
        }

        // Truy vấn thông tin user kèm theo các Role liên quan từ DB
        const user = await prisma.user.findFirst({
            where: {
                id: decoded.userId,
                deletedAt: null // Loại trừ tài khoản đã bị xóa mềm
            },
            include: {
                roles: {
                    include: {
                        role: true
                    }
                }
            }
        });

        // Nếu user không tồn tại
        if (!user) {
            return errorResponse(
                res,
                'Tài khoản không tồn tại hoặc đã bị xóa.',
                HTTP_STATUS.UNAUTHORIZED
            );
        }

        // Nếu tài khoản đã bị khóa (INACTIVE)
        if (user.status !== 'ACTIVE') {
            return errorResponse(
                res,
                'Tài khoản của bạn đã bị khóa.',
                HTTP_STATUS.UNAUTHORIZED
            );
        }

        // Đính kèm thông tin user và danh sách các role (rút gọn thành mảng string) vào req.user
        req.user = {
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            roles: user.roles.map(userRole => userRole.role.name) // Ví dụ: ['ADMIN', 'STAFF']
        };

        next();
    } catch (error) {
        console.error('Lỗi xác thực token:', error);
        return errorResponse(
            res,
            'Có lỗi xảy ra trong quá trình xác thực.',
            HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};
