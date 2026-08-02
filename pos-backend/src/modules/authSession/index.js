import {
    createHash,
    randomBytes,
    randomUUID
} from 'node:crypto';
import { errorForStatus } from '../../errors/AppError.js';

const hashToken = token =>
    createHash('sha256').update(token).digest('hex');

const parseRefreshToken = token => {
    if (typeof token !== 'string') return null;
    const separator = token.indexOf('.');
    if (separator <= 0 || separator === token.length - 1) return null;
    return {
        sessionId: token.slice(0, separator),
        secret: token.slice(separator + 1)
    };
};

export class MemorySessionStore {
    constructor({ now = () => Date.now() } = {}) {
        this.now = now;
        this.sessions = new Map();
        this.userSessions = new Map();
        this.rateLimits = new Map();
    }

    async incrementRateLimit(key, windowSeconds) {
        const current = this.rateLimits.get(key);
        if (!current || current.expiresAt <= this.now()) {
            const next = { count: 1, expiresAt: this.now() + windowSeconds * 1000 };
            this.rateLimits.set(key, next);
            return { count: next.count, retryAfterSeconds: windowSeconds };
        }
        current.count += 1;
        return {
            count: current.count,
            retryAfterSeconds: Math.max(1, Math.ceil((current.expiresAt - this.now()) / 1000))
        };
    }

    async create(sessionId, session, ttlSeconds) {
        this.sessions.set(sessionId, {
            ...session,
            expiresAt: this.now() + ttlSeconds * 1000
        });
        const sessionIds = this.userSessions.get(session.userId) || new Set();
        sessionIds.add(sessionId);
        this.userSessions.set(session.userId, sessionIds);
    }

    async revoke(sessionId) {
        const session = this.sessions.get(sessionId);
        const revoked = this.sessions.delete(sessionId);
        if (session) {
            const sessionIds = this.userSessions.get(session.userId);
            sessionIds?.delete(sessionId);
            if (sessionIds?.size === 0) this.userSessions.delete(session.userId);
        }
        return revoked;
    }

    async revokeAllForUser(userId) {
        const sessionIds = this.userSessions.get(userId) || new Set();
        for (const sessionId of sessionIds) this.sessions.delete(sessionId);
        this.userSessions.delete(userId);
        return sessionIds.size;
    }

    async rotate(sessionId, expectedHash, session, ttlSeconds) {
        const current = this.sessions.get(sessionId);
        if (!current) return { status: 'missing' };
        if (current.expiresAt <= this.now()) {
            this.sessions.delete(sessionId);
            return { status: 'expired' };
        }
        if (current.tokenHash !== expectedHash) return { status: 'mismatch' };
        this.sessions.set(sessionId, {
            ...session,
            userId: current.userId,
            expiresAt: this.now() + ttlSeconds * 1000
        });
        return { status: 'rotated', userId: current.userId };
    }
}

export const createAuthSessionModule = ({
    store,
    accessTokenSigner,
    randomId = randomUUID,
    randomSecret = () => randomBytes(32).toString('base64url'),
    refreshTtlSeconds = 7 * 24 * 60 * 60
}) => {
    const callStore = async (method, ...args) => {
        try {
            return await store[method](...args);
        } catch (error) {
            if (error?.isOperational) throw error;
            throw errorForStatus(503, 'Dịch vụ phiên đăng nhập tạm thời không khả dụng.', 'SESSION_STORE_UNAVAILABLE');
        }
    };

    const issue = async userId => {
        const sessionId = randomId();
        const refreshToken = `${sessionId}.${randomSecret()}`;
        await callStore('create',
            sessionId,
            { userId, tokenHash: hashToken(refreshToken) },
            refreshTtlSeconds
        );
        return {
            accessToken: accessTokenSigner(userId),
            refreshToken
        };
    };

    const rotate = async refreshToken => {
        const parsed = parseRefreshToken(refreshToken);
        if (!parsed) {
            throw errorForStatus(401, 'Refresh Token không hợp lệ.', 'INVALID_REFRESH_TOKEN');
        }

        const nextRefreshToken = `${parsed.sessionId}.${randomSecret()}`;
        const rotation = await callStore('rotate',
            parsed.sessionId,
            hashToken(refreshToken),
            {
                tokenHash: hashToken(nextRefreshToken)
            },
            refreshTtlSeconds
        );

        if (rotation.status === 'expired') {
            throw errorForStatus(401, 'Refresh Token đã hết hạn.', 'REFRESH_TOKEN_EXPIRED');
        }
        if (rotation.status === 'mismatch') {
            await callStore('revoke', parsed.sessionId);
            throw errorForStatus(401, 'Refresh Token đã được sử dụng lại.', 'REFRESH_TOKEN_REPLAYED');
        }
        if (rotation.status !== 'rotated') {
            throw errorForStatus(401, 'Refresh Token không hợp lệ.', 'INVALID_REFRESH_TOKEN');
        }

        const userId = rotation.userId;
        return {
            userId,
            accessToken: accessTokenSigner(userId),
            refreshToken: nextRefreshToken
        };
    };

    const revoke = async refreshToken => {
        const parsed = parseRefreshToken(refreshToken);
        if (!parsed) return false;
        return callStore('revoke', parsed.sessionId);
    };

    const revokeAllForUser = userId => callStore('revokeAllForUser', userId);

    const consumeRateLimit = async (scope, subject, { limit, windowSeconds }) => {
        const result = await callStore('incrementRateLimit', `${scope}:${subject}`, windowSeconds);
        if (result.count > limit) {
            const error = errorForStatus(429, 'Quá nhiều yêu cầu. Vui lòng thử lại sau.', 'RATE_LIMITED');
            error.retryAfterSeconds = result.retryAfterSeconds;
            throw error;
        }
        return {
            remaining: Math.max(0, limit - result.count),
            retryAfterSeconds: result.retryAfterSeconds
        };
    };

    return { issue, rotate, revoke, revokeAllForUser, consumeRateLimit };
};
