import { errorResponse } from '../utils/response.js';
import { HTTP_STATUS } from '../utils/constants.js';

export const validateRequest = (schema, source = 'body') => {
    return (req, res, next) => {
        const { error, value } = schema.validate(req[source], {
            abortEarly: false,
            stripUnknown: false,
            errors: { wrap: { label: '' } },
        });

        if (error) {
            const errors = error.details.map((detail) => ({
                code: 'VALIDATION_ERROR',
                field: detail.path.length ? detail.path.join('.') : source,
                message: detail.message,
            }));

            return errorResponse(
                res,
                'Dữ liệu không hợp lệ.',
                HTTP_STATUS.BAD_REQUEST,
                errors
            );
        }

        req[source] = value;
        next();
    };
};