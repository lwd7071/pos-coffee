# Phase 0 — Bảo toàn snapshot và feedback loop

> **Status:** Historical
> **Primary ownership:** Backend
> **Cross-stack impact:** Yes
> **Current reference:** [Current documentation](../../../README.md)
> Metrics, limits, and conclusions below are historical snapshots. Current documentation takes precedence.

Trạng thái: **hoàn tất trong workspace, chờ người dùng xác nhận**.

Ngày xác minh: 2026-07-23 (Asia/Saigon).

## Before → After

| Trước Phase 0 | Sau Phase 0 |
| --- | --- |
| `npm test` backend chạy lẫn unit/mock và ba suite ghi dữ liệu Sprint 10–12. | `test:unit`, `test:integration`, `test:all` tách rõ; `npm test` mặc định chỉ chạy unit/mock. |
| E2E dùng trực tiếp `DATABASE_URL` đang có. | Runner yêu cầu `DATABASE_URL_TEST`, từ chối URL thiếu, trùng chuỗi hoặc cùng host/port/database với `DATABASE_URL`. |
| Không có cấu hình Redis test độc lập. | `REDIS_TEST_URL` và service Redis cô lập được khai báo; chưa cài Redis client/chưa triển khai auth Redis. |
| `docs/` bị root `.gitignore` loại khỏi snapshot. | Tài liệu có thể được Git theo dõi; screenshot, script điều tra, `.env`, dependency và build output vẫn bị loại. |
| Không có workflow CI. | Workflow CI chạy backend unit và frontend test/lint/build từ checkout sạch. |
| Sprint 12 được ghi “hoàn thành 100%”. | Sprint 12 chuyển sang “đang tái nghiệm thu”; E2E chưa chạy lại không được dùng làm bằng chứng. |

## RED → GREEN đã chạy

1. RED: `tests/testDatabaseGuard.test.js` không import được
   `src/config/testDatabaseGuard.js`.
2. GREEN: 3/3 test cho URL test thiếu, URL trùng tuyệt đối và URL test riêng.
3. RED: hai URL khác credential/query nhưng cùng host/port/database không bị chặn.
4. GREEN: 4/4 test guard qua sau khi so sánh canonical database target.

## Gate đã xác minh

- Backend unit/mock: **11 files, 64 tests passed**.
- Frontend: **1 file, 7 tests passed**.
- Frontend lint: exit code 0, còn warning cũ; Phase 1 xử lý warning mới trong customer files.
- Frontend production build: **2747 modules**, exit code 0; JS chunk
  **1,942.24 kB** (gzip **525.33 kB**) và còn cảnh báo chunk lớn.
- Integration runner từ chối chạy khi thiếu `DATABASE_URL_TEST`.
- Integration runner từ chối chạy khi `DATABASE_URL_TEST` trùng `DATABASE_URL`.
- `docker compose config` chưa xác minh trên máy này vì không có Docker CLI.
- Sprint 10–12 integration/E2E chưa chạy vì chưa có database test cô lập đang hoạt động.

## Phạm vi CI

CI Phase 0 cố ý chỉ chạy các gate không ghi database: backend unit/mock và
frontend test/lint/build. Integration job sẽ chỉ được bật sau khi fixture/seed
cho database test có thể tái tạo từ checkout sạch; runner an toàn đã sẵn sàng.

## PostgreSQL re-verification addendum (2026-07-26)

- The isolated Supabase test integration suite now passes 3 files / 26 tests with exit code 0.
- The new counter tracer covers `IN_STORE + CASH + tableId:null`, completed Order/Payment persistence, management-list visibility, and unchanged Table states.
- This does not make every Phase 0?6 business path fully verified. Only paths exercised by the 26 integration tests are evidenced on real PostgreSQL.
