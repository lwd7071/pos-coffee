import { getAuthSessionModule } from '../modules/authSession/runtime.js';
import { errorResponse } from '../utils/response.js';

const positiveInteger = (value, fallback) => {
    const parsed = Number.parseInt(value, 10);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

export const authRateLimit = ({
    scope,
    limitEnv,
    windowEnv,
    defaultLimit,
    defaultWindowSeconds
}) => async (req, res, next) => {
    try {
        const result = await getAuthSessionModule().consumeRateLimit(
            scope,
            `ip:${req.ip || req.socket.remoteAddress || 'unknown'}`,
            {
                limit: positiveInteger(process.env[limitEnv], defaultLimit),
                windowSeconds: positiveInteger(
                    process.env[windowEnv],
                    defaultWindowSeconds
                )
            }
        );
        res.setHeader('X-RateLimit-Remaining', String(result.remaining));
        next();
    } catch (error) {
        if (error.status !== 429) return next(error);
        res.setHeader('Retry-After', String(error.retryAfterSeconds || 1));
        return errorResponse(
            res,
            error.message,
            error.status,
            [{ code: error.code, field: null, message: error.message }]
        );
    }
};

export const loginRateLimit = authRateLimit({
    scope: 'login',
    limitEnv: 'AUTH_LOGIN_RATE_LIMIT',
    windowEnv: 'AUTH_LOGIN_RATE_WINDOW_SECONDS',
    defaultLimit: 10,
    defaultWindowSeconds: 15 * 60
});

export const registerRateLimit = authRateLimit({
    scope: 'register',
    limitEnv: 'AUTH_REGISTER_RATE_LIMIT',
    windowEnv: 'AUTH_REGISTER_RATE_WINDOW_SECONDS',
    defaultLimit: 5,
    defaultWindowSeconds: 60 * 60
});

export const refreshRateLimit = authRateLimit({
    scope: 'refresh',
    limitEnv: 'AUTH_REFRESH_RATE_LIMIT',
    windowEnv: 'AUTH_REFRESH_RATE_WINDOW_SECONDS',
    defaultLimit: 30,
    defaultWindowSeconds: 15 * 60
});

export const consumeAuthenticatedTraffic = userId =>
    getAuthSessionModule().consumeRateLimit(
        'authenticated',
        `user:${userId}`,
        {
            limit: positiveInteger(process.env.AUTH_AUTHENTICATED_RATE_LIMIT, 300),
            windowSeconds: positiveInteger(
                process.env.AUTH_AUTHENTICATED_RATE_WINDOW_SECONDS,
                60
            )
        }
    );
