# POS System — System Overview

> **Status:** Current
> **Last verified:** 2026-08-02
> Chi tiết và lịch sử xem tại [docs/README.md](../README.md).

## 1. Mục tiêu

Hệ thống POS và quản lý cửa hàng phục vụ ba nhóm người dùng:

- `ADMIN`: quản trị master data, user/role, kho, tài chính, báo cáo và PaymentAccount.
- `STAFF`: vận hành bàn, POS, Order, nhập kho và xác nhận thanh toán.
- `USER`: xem menu, quản lý giỏ hàng/địa chỉ, đặt/xem và đánh giá Order của chính mình.

## 2. Monorepo

```text
pos-backend/    Node.js, Express, Prisma, PostgreSQL, Socket.IO
pos-frontend/   React, Vite, React Query, Zustand
docs/           Canonical docs và lịch sử triển khai
```

Backend dùng Route → Controller → Service/Module → Prisma. Các complexity boundary chính là Order Intake, Access Policy, Auth Session, Storage và Realtime Delivery.

## 3. Domain hiện hành

### Fulfillment

- `IN_STORE + tableId`: phục vụ bàn.
- `IN_STORE + tableId:null`: mang đi tại quầy.
- `ONLINE + DELIVERY`: bắt buộc Address thuộc USER.
- `ONLINE + TAKEAWAY`: không Address, không Table.

### Payment

- Methods: `CASH`, `BANKING`, `MOMO`, `VNPAY`.
- CASH không gắn PaymentAccount.
- BANKING/MOMO/VNPAY là QR tĩnh, bắt buộc ghim active PaymentAccount đúng type.
- QR Payment bắt đầu PENDING; STAFF/ADMIN xác nhận thủ công.
- Không có gateway SDK, redirect, callback, webhook hoặc IPN runtime.
- `PaymentTransaction`, MoMo AIO và QuickPay chỉ là lịch sử đã bị loại bỏ.

### Order integrity

- Backend tính lại price, availability, coupon và total.
- Một Order có tối đa một Payment và một Income effect.
- CouponUsage, table occupancy, inventory deduction và completion có DB/application guards chống race/replay.
- Stock chỉ bị trừ khi Order chuyển sang COMPLETED.

### Review

- USER owner chỉ review Order COMPLETED; một Order tối đa một Review và không sửa/xóa.
- ADMIN chủ động gọi Groq để sinh Báo cáo AI từ tối đa 50 comment mới nhất trong khoảng ngày; báo cáo không lưu DB và lỗi AI không làm mất thống kê.
- ADMIN xem list/filter và analytics tổng quan theo date range.

## 4. Database

- PostgreSQL/Supabase qua Prisma.
- 21 application tables và 12 enums.
- Sáu migration hiện có: baseline, fulfillment, integrity guards, static QR PaymentAccount binding, Review, và xóa cột AI cũ.
- `schema.postgresql.sql` đồng bộ với schema cuối nhưng là destructive rebuild snapshot, không phải migration deploy.
- Chi tiết: [Database schema audit](../backend/database-schema-audit.md).

## 5. Auth, storage và realtime

- Access JWT ngắn hạn được frontend persist trong localStorage qua Zustand key `pos-auth-storage`.
- Opaque refresh session chỉ đi qua HttpOnly cookie và không nằm trong JavaScript storage.
- Auth Session có Memory và Redis adapter; test runtime có thể dùng Memory.
- Storage Module có Local filesystem và Supabase adapter.
- Socket.IO handshake xác thực JWT; rooms `user:<id>` và `staff`.
- HTTP và Socket authorization dùng chung Access Policy.

Không suy rộng fake/mock/localhost test thành bằng chứng Redis, Supabase Storage hoặc reverse-proxy/TLS production.

## 6. Frontend

- Customer: menu, cart, auth, DELIVERY/TAKEAWAY, checkout, success, addresses, Order history và Review modal.
- Staff: table grid, POS, counter order, manual payment confirmation và Order management.
- Admin: dashboard và quản trị catalog/user/table/payment account/inventory/cash/Review.
- React Query quản lý server state; Zustand quản lý local/auth/cart/socket state.
- Chi tiết: [Frontend architecture](../frontend/architecture.md).

## 7. Public contracts

- HTTP response: `success/message/data/errors/meta`.
- Product public projection không lộ recipe/ingredient/cost.
- USER Order/Address/Review luôn có ownership enforcement từ server.
- Public PaymentAccount active-list trả array QR accounts.
- API reference: [docs/backend/api.md](../backend/api.md).

## 8. Testing và safety

Backend:

```powershell
npm run test:unit
npm run test:integration
```

Integration runner yêu cầu `DATABASE_URL_TEST` khác database chính. Không chạy integration/E2E tạo fixture trên production.

Frontend:

```powershell
npm test
npm run lint
npm run build
```

Gate chạy ngày 2026-07-29:

- Prisma schema validation: exit `0`.
- Backend full suite: 74 files, 246 tests passed.
- Schema focused suites: 2 files, 11 tests passed, gồm contract Review/snapshot.
- Frontend: 45 files, 90 tests passed hai lần liên tiếp với tối đa 2 workers.
- Frontend lint: exit 0, còn 7 Fast Refresh warnings.
- Production build: 2.757 modules, hoàn tất trong 1,19 giây.

Backend unit chạy ngoài restricted sandbox, exit code `0`:

```text
RUN  v4.1.10 D:/POS/pos-backend

Test Files  74 passed (74)
     Tests  246 passed (246)
  Start at  21:17:44
  Duration  17.16s
```

Frontend test, exit code `0`:

```text
RUN  v4.1.10 D:/POS/pos-frontend

Test Files  38 passed (38)
     Tests  65 passed (65)
  Start at  21:26:23
  Duration  20.44s
```

Restricted Windows sandbox có thể chặn Vitest fork bằng `spawn EPERM`. Một lần chạy trong môi trường này trả `Test Files no tests`, `Tests no tests`, `Errors 66 errors`; kết quả worker chưa khởi tạo không được xem là business regression trước khi chạy lại trong môi trường cho phép spawn.

Không chạy integration trong lượt đồng bộ docs vì `.env` không có `DATABASE_URL_TEST`/`DIRECT_URL_TEST`. Log cũ trong Phase/Sprint vẫn được giữ như bằng chứng lịch sử theo thời điểm.

## 9. Bản đồ tài liệu

- [Glossary](./glossary.md)
- [Domain model](./domain-model.md)
- [Business rules](./business-rules.md)
- [Backend API](../backend/api.md)
- [Frontend architecture](../frontend/architecture.md)
- [Project roadmap lịch sử](../history/project-roadmap.md)
- [Backend Phase history](../history/backend/phases/)
- [Frontend history](../history/frontend/)

## 10. Nguyên tắc đọc lịch sử

Tài liệu dưới `docs/history/` phản ánh trạng thái tại thời điểm thực hiện. Khi có mâu thuẫn, `system-overview.md` và tài liệu canonical dưới `docs/common`, `docs/backend`, `docs/frontend` là nguồn tham chiếu hiện hành.
