import { errorResponse } from '../utils/response.js';
import { HTTP_STATUS } from '../utils/constants.js';

/**
 * Middleware phân quyền truy cập dựa trên danh sách Roles được cho phép
 * @param {...string} allowedRoles - Danh sách các role được quyền truy cập (ví dụ: 'ADMIN', 'STAFF')
 */
export const authorize = (...allowedRoles) => {
    return (req, res, next) => {
        // Đảm bảo thông tin user đã được gắn bởi authMiddleware trước đó
        if (!req.user || !req.user.roles) {
            return errorResponse(
                res,
                'Không tìm thấy thông tin xác thực của người dùng.',
                HTTP_STATUS.UNAUTHORIZED
            );
        }

        // Kiểm tra xem user có chứa ít nhất một role nằm trong allowedRoles không
        const hasRole = req.user.roles.some(role => allowedRoles.includes(role));

        if (!hasRole) {
            return errorResponse(
                res,
                'Bạn không có quyền thực hiện hành động này.',
                HTTP_STATUS.FORBIDDEN
            );
        }

        next();
    };
};
