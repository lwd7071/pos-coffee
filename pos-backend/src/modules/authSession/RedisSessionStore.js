import { createClient } from 'redis';

const ROTATE_SCRIPT = `
local raw = redis.call('GET', KEYS[1])
if not raw then return 0 end
local session = cjson.decode(raw)
local userSessionsKey = ARGV[4] .. session.userId .. ':sessions'
if session.tokenHash ~= ARGV[1] then
  redis.call('DEL', KEYS[1])
  redis.call('SREM', userSessionsKey, ARGV[5])
  return -1
end
session.tokenHash = ARGV[2]
redis.call('SET', KEYS[1], cjson.encode(session), 'EX', ARGV[3])
redis.call('SADD', userSessionsKey, ARGV[5])
redis.call('EXPIRE', userSessionsKey, ARGV[3])
return tostring(session.userId)
`;

const RATE_LIMIT_SCRIPT = `
local count = redis.call('INCR', KEYS[1])
if count == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end
local ttl = redis.call('TTL', KEYS[1])
return { count, ttl }
`;

export class RedisSessionStore {
    constructor({
        url,
        client,
        keyPrefix = 'pos:auth:'
    } = {}) {
        this.client = client || createClient({ url });
        this.keyPrefix = keyPrefix;
        this.connectPromise = null;
        this.client.on?.('error', () => {});
    }

    sessionKey(sessionId) {
        return `${this.keyPrefix}session:${sessionId}`;
    }

    userSessionsKey(userId) {
        return `${this.keyPrefix}user:${userId}:sessions`;
    }

    rateLimitKey(key) {
        return `${this.keyPrefix}rate:${key}`;
    }

    async ensureConnected() {
        if (this.client.isOpen) return;
        if (!this.connectPromise) {
            this.connectPromise = this.client.connect()
                .finally(() => {
                    this.connectPromise = null;
                });
        }
        await this.connectPromise;
    }

    async create(sessionId, session, ttlSeconds) {
        await this.ensureConnected();
        await this.client.multi()
            .set(this.sessionKey(sessionId), JSON.stringify(session), { EX: ttlSeconds })
            .sAdd(this.userSessionsKey(session.userId), sessionId)
            .expire(this.userSessionsKey(session.userId), ttlSeconds)
            .exec();
    }

    async rotate(sessionId, expectedHash, session, ttlSeconds) {
        await this.ensureConnected();
        const result = await this.client.eval(ROTATE_SCRIPT, {
            keys: [this.sessionKey(sessionId)],
            arguments: [
                expectedHash,
                session.tokenHash,
                String(ttlSeconds),
                `${this.keyPrefix}user:`,
                sessionId
            ]
        });

        if (Number(result) === 0) return { status: 'missing' };
        if (Number(result) === -1) return { status: 'mismatch' };
        return { status: 'rotated', userId: Number(result) };
    }

    async revoke(sessionId) {
        await this.ensureConnected();
        const raw = await this.client.get(this.sessionKey(sessionId));
        if (!raw) return false;
        const session = JSON.parse(raw);
        await this.client.multi()
            .del(this.sessionKey(sessionId))
            .sRem(this.userSessionsKey(session.userId), sessionId)
            .exec();
        return true;
    }

    async revokeAllForUser(userId) {
        await this.ensureConnected();
        const userKey = this.userSessionsKey(userId);
        const sessionIds = await this.client.sMembers(userKey);
        const transaction = this.client.multi();
        for (const sessionId of sessionIds) {
            transaction.del(this.sessionKey(sessionId));
        }
        transaction.del(userKey);
        await transaction.exec();
        return sessionIds.length;
    }

    async incrementRateLimit(key, windowSeconds) {
        await this.ensureConnected();
        const [count, ttl] = await this.client.eval(RATE_LIMIT_SCRIPT, {
            keys: [this.rateLimitKey(key)],
            arguments: [String(windowSeconds)]
        });
        return {
            count: Number(count),
            retryAfterSeconds: Math.max(1, Number(ttl))
        };
    }

    async close() {
        if (this.client.isOpen) await this.client.quit();
    }
}
