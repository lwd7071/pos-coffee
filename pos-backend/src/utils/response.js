import { HTTP_STATUS } from './constants.js';

// Trả về response thành công
export const successResponse = (res, data, message = 'Thành công', statusCode = HTTP_STATUS.OK) => {
    return res.status(statusCode).json({
        success: true,
        message,
        data,
    });
};

// Trả về response lỗi
export const errorResponse = (res, message = 'Lỗi server', statusCode = HTTP_STATUS.BAD_REQUEST) => {
    return res.status(statusCode).json({
        success: false,
        message,
    });
};

// Trả về response có pagination
export const paginatedResponse = (res, data, pagination, message = 'Thành công') => {
    return res.status(HTTP_STATUS.OK).json({
        success: true,
        message,
        data,
        pagination,
    });
};