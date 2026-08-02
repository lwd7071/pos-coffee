# Phase 9 — Realtime Delivery Module

> **Status:** Historical
> **Primary ownership:** Backend
> **Cross-stack impact:** Yes
> **Current reference:** [Current documentation](../../../README.md)
> Metrics, limits, and conclusions below are historical snapshots. Current documentation takes precedence.

**Trạng thái:** Hoàn tất trong workspace ngày 2026-07-25. Dừng trước Phase 10.

## Before

- Socket.IO chấp nhận client anonymous; `auth.token` từ frontend không được server kiểm tra.
- Mọi event dùng `io.emit`, nên toàn bộ client nhận Order, Table và Stock payload.
- Customer frontend tự lọc `customerId` sau khi đã nhận payload; đây không phải data isolation.
- Service biết trực tiếp Socket.IO và tự chọn event/payload.
- HTTP middleware và Socket không dùng chung authentication/role policy.
- Event phát toàn bộ Prisma object, gồm nhiều field không cần cho UI.
- Source chỉ có server-push nhưng một số tài liệu gọi là “hai chiều”.

## After

### Access Policy Module

Interface dùng chung cho HTTP và Socket:

- `authenticate(token) -> identity`
- `hasAnyRole(identity, allowedRoles)`
- `roomsFor(identity) -> ["user:<id>", "staff"?]`

Implementation xác minh access JWT, nạp user chưa soft-delete, từ chối account không `ACTIVE` và project identity/roles. `protect`, `authorize` và Socket handshake đều gọi cùng Module này.

Socket handshake nhận token từ `handshake.auth.token` hoặc `Authorization: Bearer ...`. Lỗi trả qua `connect_error` với `data.code`. Socket CORS dùng whitelist `CORS_ORIGINS`, không còn `origin: "*"`.

### Rooms và scoped delivery

- Mọi identity vào room riêng `user:<id>`.
- `ADMIN` hoặc `STAFF` đồng thời vào room `staff`.
- `order:new` và `order:statusUpdated` chỉ tới room owner (nếu có `customerId`) và room `staff`.
- `table:statusUpdated` và `stock:lowAlert` chỉ tới room `staff`.
- Hai USER client khác nhau không nhận Order của nhau.

Realtime Delivery Module cung cấp Interface nghiệp vụ:

- `orderCreated(order)`
- `orderStatusUpdated(order)`
- `tableStatusUpdated(table)`
- `stockLow(ingredients)`

Order/Table services không còn import Socket.IO hoặc gọi `io.emit`. Implementation giữ room selection và DTO mapping tại một Locality duy nhất.

### DTO tối thiểu

Order events:

```json
{
  "id": "order-id",
  "orderCode": "ORD-001",
  "status": "PROCESSING",
  "customerId": "owner-id"
}
```

Table event chỉ có `id`, `status`. Mỗi Stock item chỉ có `id`, `name`, `currentStock`, `minStock`, `unit`.

Frontend tiếp tục gửi access JWT trong Socket auth. Store nay lưu `connectionError.code/message` khi handshake bị từ chối và xóa lỗi sau connect/disconnect thành công.

## TDD tracer bullets

1. Anonymous handshake:
   - RED: client không token nhận `connect`, test nhận `{ connected: true }`.
   - GREEN: nhận `connect_error.data.code = "UNAUTHORIZED"`.
2. Authenticated rooms:
   - RED: emit tới `user:customer-1` và `staff` không client nào nhận.
   - GREEN: USER chỉ nhận room riêng; STAFF nhận room `staff`.
3. Order status isolation:
   - RED: chưa có Realtime Delivery Module.
   - GREEN: owner + STAFF nhận DTO; USER khác nhận `[]`.
4. New Order isolation:
   - RED: `delivery.orderCreated is not a function`.
   - GREEN: owner + STAFF nhận `order:new`; USER khác không nhận.
5. Operational events:
   - RED: `delivery.tableStatusUpdated is not a function`.
   - GREEN: Table/Stock chỉ tới STAFF và dùng whitelist DTO.
6. Frontend handshake error:
   - RED: không có listener `connect_error`.
   - GREEN: store expose structured `connectionError`.

Các test Socket dùng HTTP server và `socket.io-client` thật trên localhost; Prisma user lookup được thay bằng test double cô lập, không dùng database.

## Gate cuối

- Backend `npm test`: **64 test files, 161 tests passed**.
- Realtime regression tập trung: **7 test files, 35 tests passed**.
- Frontend `npm test`: **17 test files, 24 tests passed**.
- Frontend `npm run lint`: exit 0, còn **30 warning legacy**, không có warning mới từ file Phase 9.
- Frontend `npm run build`: **2749 modules**, **1.55s**; JS chính **1,943.79 kB**, gzip **525.90 kB**; còn chunk warning cho Phase 10.

Unit command vẫn loại ba suite Sprint 10–12 phụ thuộc database theo guard Phase 0.

## Chưa xác minh runtime / technical debt

- Không chạy browser E2E hoặc PostgreSQL integration vì không có `DATABASE_URL_TEST`.
- Chưa kiểm tra qua reverse proxy/TLS/deployment URL thật.
- Đây là authenticated server-push. Không có client command, subscription acknowledgement hoặc nghiệp vụ hai chiều; tài liệu không gọi luồng này là “two-way”.
- Client vẫn giữ access JWT theo quyết định Phase 7; memory-only access token và bundle splitting thuộc Phase 10.
- Event emit là best-effort sau transaction; chưa có outbox/retry bảo đảm giao event khi process chết giữa DB commit và emit.
