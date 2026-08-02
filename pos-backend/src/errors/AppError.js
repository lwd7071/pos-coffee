const DEFAULT_CODES = {
    400: 'BAD_REQUEST',
    401: 'UNAUTHORIZED',
    403: 'FORBIDDEN',
    404: 'NOT_FOUND',
    409: 'CONFLICT'
};

export class AppError extends Error {
    constructor(status, message, code = DEFAULT_CODES[status] || 'APPLICATION_ERROR') {
        super(message);
        this.name = this.constructor.name;
        this.status = status;
        this.statusCode = status;
        this.code = code;
        this.isOperational = true;
        Error.captureStackTrace?.(this, this.constructor);
    }
}

export class BadRequestError extends AppError {
    constructor(message, code = DEFAULT_CODES[400]) {
        super(400, message, code);
    }
}

export class UnauthorizedError extends AppError {
    constructor(message, code = DEFAULT_CODES[401]) {
        super(401, message, code);
    }
}

export class ForbiddenError extends AppError {
    constructor(message, code = DEFAULT_CODES[403]) {
        super(403, message, code);
    }
}

export class NotFoundError extends AppError {
    constructor(message, code = DEFAULT_CODES[404]) {
        super(404, message, code);
    }
}

export class ConflictError extends AppError {
    constructor(message, code = DEFAULT_CODES[409]) {
        super(409, message, code);
    }
}

const ERROR_TYPES = new Map([
    [400, BadRequestError],
    [401, UnauthorizedError],
    [403, ForbiddenError],
    [404, NotFoundError],
    [409, ConflictError]
]);

export const errorForStatus = (status, message, code) => {
    const ErrorType = ERROR_TYPES.get(status);
    return ErrorType
        ? new ErrorType(message, code)
        : new AppError(status, message, code);
};
