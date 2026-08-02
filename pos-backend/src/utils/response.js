import { HTTP_STATUS } from './constants.js';

const ERROR_CODES_BY_STATUS = {
    400: 'BAD_REQUEST',
    401: 'UNAUTHORIZED',
    403: 'FORBIDDEN',
    404: 'NOT_FOUND',
    409: 'CONFLICT',
    500: 'INTERNAL_SERVER_ERROR',
};

const defaultError = (statusCode, message) => ({
    code: ERROR_CODES_BY_STATUS[statusCode] || 'REQUEST_ERROR',
    field: null,
    message,
});

export const successResponse = (
    res,
    data,
    message = 'Thành công',
    statusCode = HTTP_STATUS.OK,
    meta = null
) => {
    return res.status(statusCode).json({
        success: true,
        message,
        data: data ?? null,
        errors: null,
        meta,
    });
};

export const errorResponse = (
    res,
    message = 'Lỗi server',
    statusCode = HTTP_STATUS.BAD_REQUEST,
    errors = null
) => {
    return res.status(statusCode).json({
        success: false,
        message,
        data: null,
        errors: errors ?? [defaultError(statusCode, message)],
        meta: null,
    });
};

export const paginatedResponse = (
    res,
    data,
    pagination,
    message = 'Thành công'
) => {
    return successResponse(
        res,
        data,
        message,
        HTTP_STATUS.OK,
        { pagination }
    );
};