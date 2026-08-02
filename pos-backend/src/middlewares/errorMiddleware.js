import { HTTP_STATUS } from '../utils/constants.js';
import { errorResponse } from '../utils/response.js';

export const notFoundHandler = (req, res) => {
    const message = `Route ${req.originalUrl} không tồn tại`;
    return errorResponse(
        res,
        message,
        HTTP_STATUS.NOT_FOUND,
        [{ code: 'ROUTE_NOT_FOUND', field: null, message }]
    );
};

export const errorHandler = (err, req, res, _next) => {
    void _next;
    const statusCode =
        err.statusCode || err.status || HTTP_STATUS.INTERNAL_SERVER_ERROR;
    const message = err.message || 'Lỗi server';
    const errors = Array.isArray(err.errors)
        ? err.errors
        : err.code || err.field
            ? [{ code: err.code || 'REQUEST_ERROR', field: err.field ?? null, message }]
            : null;

    return errorResponse(res, message, statusCode, errors);
};