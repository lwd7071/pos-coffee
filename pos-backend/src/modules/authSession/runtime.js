import jwt from 'jsonwebtoken';
import {
    createAuthSessionModule,
    MemorySessionStore
} from './index.js';
import { RedisSessionStore } from './RedisSessionStore.js';

const DURATION_UNITS = {
    s: 1,
    m: 60,
    h: 60 * 60,
    d: 24 * 60 * 60
};

export const parseDurationSeconds = (value, fallbackSeconds) => {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    const match = String(value || '').trim().match(/^(\d+)([smhd])?$/i);
    if (!match) return fallbackSeconds;
    return Number(match[1]) * (DURATION_UNITS[match[2]?.toLowerCase()] || 1);
};

let runtime;

export const getAuthSessionModule = () => {
    if (runtime) return runtime;

    const useMemory =
        process.env.AUTH_SESSION_STORE === 'memory' ||
        process.env.NODE_ENV === 'test' ||
        Boolean(process.env.VITEST);
    const store = useMemory
        ? new MemorySessionStore()
        : new RedisSessionStore({
            url: process.env.REDIS_URL,
            keyPrefix: process.env.REDIS_KEY_PREFIX || 'pos:auth:'
        });
    const refreshTtlSeconds = parseDurationSeconds(
        process.env.REFRESH_SESSION_TTL || process.env.JWT_REFRESH_EXPIRES_IN,
        7 * 24 * 60 * 60
    );

    runtime = createAuthSessionModule({
        store,
        refreshTtlSeconds,
        accessTokenSigner: userId => jwt.sign(
            { userId },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '15m' }
        )
    });
    return runtime;
};
