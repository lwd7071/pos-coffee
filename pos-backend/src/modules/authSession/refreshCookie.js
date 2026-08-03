import { parseDurationSeconds } from './runtime.js';

export const getRefreshCookieName = () =>
    process.env.AUTH_REFRESH_COOKIE_NAME || 'pos_refresh';

export const refreshCookieOptions = () => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict',
    path: '/api/v1/auth',
    maxAge: parseDurationSeconds(
        process.env.REFRESH_SESSION_TTL || process.env.JWT_REFRESH_EXPIRES_IN,
        7 * 24 * 60 * 60
    ) * 1000
});

export const readRefreshCookie = request => {
    const cookieHeader = request.headers.cookie;
    if (!cookieHeader) return null;
    for (const cookie of cookieHeader.split(';')) {
        const [name, ...valueParts] = cookie.trim().split('=');
        if (name === getRefreshCookieName()) {
            return decodeURIComponent(valueParts.join('='));
        }
    }
    return null;
};

export const setRefreshCookie = (response, token) => {
    response.cookie(getRefreshCookieName(), token, refreshCookieOptions());
};

export const clearRefreshCookie = response => {
    const options = refreshCookieOptions();
    delete options.maxAge;
    response.clearCookie(getRefreshCookieName(), options);
};
