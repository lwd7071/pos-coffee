import { getAccessPolicy } from '../modules/accessPolicy/index.js';
import { errorResponse } from '../utils/response.js';
import { HTTP_STATUS } from '../utils/constants.js';
import { consumeAuthenticatedTraffic } from './authRateLimit.js';

export const protect = async (req, res, next) => {
    try {
        const authorization = req.headers.authorization;
        const token = authorization?.startsWith('Bearer ')
            ? authorization.slice(7)
            : null;
        const identity = await getAccessPolicy().authenticate(token);

        try {
            const rateLimit = await consumeAuthenticatedTraffic(identity.id);
            res.setHeader('X-RateLimit-Remaining', String(rateLimit.remaining));
        } catch (error) {
            if (error.retryAfterSeconds) {
                res.setHeader('Retry-After', String(error.retryAfterSeconds));
            }
            return errorResponse(
                res,
                error.message,
                error.status || HTTP_STATUS.SERVICE_UNAVAILABLE,
                [{ code: error.code, field: null, message: error.message }]
            );
        }

        req.user = identity;
        next();
    } catch (error) {
        if (error.status === HTTP_STATUS.UNAUTHORIZED) {
            return errorResponse(
                res,
                error.message,
                HTTP_STATUS.UNAUTHORIZED,
                [{ code: error.code, field: null, message: error.message }]
            );
        }

        console.error('Access policy authentication failed:', error);
        return errorResponse(
            res,
            'Authentication could not be completed.',
            HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};
