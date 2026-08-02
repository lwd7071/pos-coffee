import { getAccessPolicy } from '../modules/accessPolicy/index.js';
import { errorResponse } from '../utils/response.js';
import { HTTP_STATUS } from '../utils/constants.js';

export const authorize = (...allowedRoles) => (req, res, next) => {
    if (!req.user?.roles) {
        return errorResponse(
            res,
            'Authenticated user information is missing.',
            HTTP_STATUS.UNAUTHORIZED
        );
    }

    if (!getAccessPolicy().hasAnyRole(req.user, allowedRoles)) {
        return errorResponse(
            res,
            'You do not have permission to perform this action.',
            HTTP_STATUS.FORBIDDEN
        );
    }

    next();
};
