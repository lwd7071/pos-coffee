import { HTTP_STATUS } from '../utils/constants.js';

// Xử lý route không tồn tại - 404
export const notFoundHandler = (req, res, next) => {
    res.status(HTTP_STATUS.NOT_FOUND).json({
        success: false,
        message: `Route ${req.originalUrl} không tồn tại`,
    });
};

// Xử lý lỗi toàn cục
export const errorHandler = (err, req, res, next) => {
    // Lấy status code từ lỗi, nếu không có thì mặc định 500
    const statusCode = err.statusCode || err.status || HTTP_STATUS.INTERNAL_SERVER_ERROR;


    // Lấy message từ lỗi, nếu không có thì mặc định 'Lỗi server'
    const message = err.message || 'Lỗi server';

    // Tạo object response
    const response = {
        success: false,
        message,
    };

    // Nếu đang ở môi trường dev thì hiển thị thêm stack trace để debug
    if (process.env.NODE_ENV === 'development') {
        response.stack = err.stack;
    }

    res.status(statusCode).json(response);
};