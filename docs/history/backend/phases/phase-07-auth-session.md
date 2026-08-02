# Phase 7 — Auth session Module với Redis

> **Status:** Historical
> **Primary ownership:** Backend
> **Cross-stack impact:** Yes
> **Current reference:** [Current documentation](../../../README.md)
> Metrics, limits, and conclusions below are historical snapshots. Current documentation takes precedence.

**Trạng thái:** Hoàn tất trong workspace ngày 2026-07-24. Dừng trước Phase 8.

## Before

- Login trả cả access JWT và refresh JWT trong JSON.
- Refresh nhận token từ request body; frontend lưu refresh token trong Zustand/localStorage.
- Logout là stateless, không thu hồi phiên.
- Khóa/xóa user hoặc đổi mật khẩu không thu hồi mọi phiên.
- Không có rate limit tách biệt cho register, login, refresh và authenticated traffic.

## After

### Kiến trúc

`Auth session Module` cung cấp Interface nhỏ:

- `issue(userId)`
- `rotate(refreshToken)`
- `revoke(refreshToken)`
- `revokeAllForUser(userId)`
- `consumeRateLimit(scope, subject, policy)`

Implementation che token hashing, TTL, rotation/replay policy, revocation và lỗi storage. Hai Adapter thật ở ranh giới Module:

- `RedisSessionStore`: Adapter runtime dùng dependency `redis`, Redis key TTL và Lua cho rotate/rate-limit có điều kiện.
- `MemorySessionStore`: Adapter cô lập dùng cho unit/HTTP tests.

Không tạo Repository pass-through; Redis-specific complexity nằm trong Adapter để tăng Locality và giữ controller/service không biết key schema.

### Token/cookie contract

- Access token vẫn là JWT ngắn hạn và được trả trong JSON.
- Refresh token là opaque random token; Redis chỉ lưu SHA-256 hash cùng `userId` và TTL.
- Login đặt refresh token bằng cookie `HttpOnly`, `SameSite=Strict`, path `/api/v1/auth`; `Secure` bật trong production.
- Refresh chỉ đọc cookie, rotate token và đặt cookie mới. Token cũ bị replay sẽ bị từ chối và phiên bị thu hồi.
- Logout thu hồi phiên rồi clear cookie.
- Khóa/xóa user hoặc đổi password gọi `revokeAllForUser`.
- Frontend bật credential cookies và gom các request 401 đồng thời vào một refresh promise.

### Rate limit

Register, login và refresh có scope/cấu hình riêng. Authenticated traffic dùng scope theo user. Khi Session Store lỗi, auth/rate-limit fail closed với `503 SESSION_STORE_UNAVAILABLE`; vượt hạn mức trả `429`.

## TDD tracer bullets

Mỗi hành vi được đưa qua RED → implementation tối thiểu GREEN:

1. Issue/rotate opaque token.
2. Replay token cũ.
3. Expiration.
4. Logout revoke.
5. Revoke mọi session của user.
6. Fixed-window rate limit.
7. Redis unavailable fail closed.
8. Login cookie contract.
9. Cookie-only refresh/rotation/replay.
10. Logout clear cookie.
11. Account lock và password change revoke.
12. Login/register/refresh/authenticated rate-limit scopes.
13. Credentialed CORS.
14. Frontend 401 refresh/retry và redirect policy.

Ví dụ lỗi RED đã quan sát:

- Login còn trả JWT refresh token và không có `Set-Cookie`.
- Refresh trả `400` khi body trống.
- Replay trả mã lỗi generic thay vì bị nhận diện.
- Logout ban đầu không set cookie hết hạn.
- Tracer cuối: cookie-only logout trả `401` vì route còn bị access-JWT `protect` chặn; sau khi bỏ guard thừa, logout trả `200`, clear cookie và token cũ refresh trả `401`.
- Request thứ ba của login limiter vẫn trả `200`.
- Frontend trả thẳng `Unauthorized` thay vì refresh và retry.
- Redis rotation ban đầu chỉ gia hạn session key, không gia hạn user-session index; Adapter test RED buộc Lua `SADD` lại session ID và `EXPIRE` index cùng TTL để `revokeAllForUser` không bỏ sót session đã rotate.

## Gate cuối

Chạy trên snapshot sau implementation:

- Backend `npm test`: **52 test files, 138 tests passed**.
- Backend `npx eslint src tests`: exit 0, không output lỗi.
- `npx prisma validate`: schema hợp lệ.
- Frontend `npm test -- --run`: **16 test files, 23 tests passed**.
- Frontend `npm run lint`: exit 0, còn **30 warning legacy**, không warning mới trong file Phase 7.
- Frontend `npm run build`: **2749 modules**, build thành công trong **1.45s**; JS chính **1,943.58 kB**, gzip **525.84 kB**, còn chunk-size warning cho Phase 10.
- `npm audit --omit=dev`: **0 production vulnerabilities**. `npm install` vẫn báo 2 dev vulnerabilities; không chạy sửa tự động.

Các suite Sprint 10–12 phụ thuộc database bị loại khỏi unit command theo guard Phase 0.

## Chưa xác minh runtime

- Máy hiện tại không có Docker/`redis-server` và không có Redis test listener, nên chưa chạy Redis Adapter với server thật. `RedisSessionStore` được contract-test qua fake Redis client, gồm TTL/hash storage và Lua result mapping.
- Không có `DATABASE_URL_TEST` cô lập, nên không chạy PostgreSQL integration, migration hoặc browser E2E.
- Không đổi `.env` đang dùng và không chạm database hiện tại.
- Access JWT hiện vẫn được frontend persist trong localStorage; việc chuyển sang memory-only không thuộc public Interface đã khóa của Phase 7.
- Register frontend auto-login bằng cách gọi login sau khi register; endpoint register tự nó không phát session.

Phase 8 Storage Module chưa bắt đầu.
