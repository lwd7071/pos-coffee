# Phase 2 — DELIVERY / TAKEAWAY

> **Status:** Historical
> **Primary ownership:** Backend
> **Cross-stack impact:** Yes
> **Current reference:** [Current documentation](../../../README.md)
> Metrics, limits, and conclusions below are historical snapshots. Current documentation takes precedence.

Trạng thái: **hoàn tất implementation và kiểm thử không cần DB trong workspace; integration DB chưa xác minh**.

Ngày xác minh: 2026-07-23 (Asia/Saigon).

## Before → After

| Trước Phase 2 | Sau Phase 2 |
| --- | --- |
| `ONLINE` dùng sự hiện diện của `addressId` để ngầm hiểu giao hàng; không có trường lưu hình thức nhận hàng. | `Order.fulfillmentType` lưu rõ `DELIVERY` hoặc `TAKEAWAY`; `IN_STORE` lưu `null`. |
| USER có thể gửi `IN_STORE`; ADMIN/STAFF có thể gửi `ONLINE` tới service. | Module `resolveOrderFulfillment` buộc USER chỉ tạo `ONLINE`, ADMIN/STAFF chỉ tạo `IN_STORE`. |
| Mọi đơn `ONLINE` bắt buộc địa chỉ; TAKEAWAY không thể biểu diễn đúng. | DELIVERY bắt buộc địa chỉ thuộc USER; TAKEAWAY cấm `addressId` và `tableId`. |
| Checkout chỉ gửi `orderType: ONLINE`; lịch sử suy luận nhãn từ `orderType`. | Checkout gửi `fulfillmentType`; success/history/detail hiển thị giá trị persisted. |
| Chưa có migration cho dữ liệu ONLINE cũ. | Migration backfill ONLINE → DELIVERY và thêm shape check `NOT VALID` để không che giấu dữ liệu legacy cần audit. |

## Tracer bullets RED → GREEN

1. Role USER: RED vì `resolveOrderFulfillment` chưa tồn tại; GREEN khi USER + IN_STORE bị từ chối.
2. DELIVERY: RED vì thiếu địa chỉ vẫn được nhận; GREEN khi bắt buộc `addressId`.
3. TAKEAWAY: từng RED rồi GREEN cho `addressId` và `tableId`.
4. Fulfillment bắt buộc: RED khi ONLINE thiếu giá trị vẫn qua; GREEN khi chỉ nhận `DELIVERY | TAKEAWAY`.
5. STAFF: RED khi ONLINE vẫn qua; GREEN khi STAFF/ADMIN chỉ được tạo IN_STORE.
6. Joi: từng RED rồi GREEN cho payload TAKEAWAY hợp lệ, DELIVERY thiếu địa chỉ và TAKEAWAY có bàn.
7. Service: RED vì order create chưa persist `fulfillmentType`; GREEN khi service dùng module fulfillment và kiểm tra chủ địa chỉ trong transaction.
8. Checkout UI: RED vì POST `/orders` thiếu `fulfillmentType`; GREEN khi payload dùng lựa chọn trong cart.
9. Presentation: RED vì module nhãn chưa tồn tại; GREEN với nhãn DELIVERY/TAKEAWAY/IN_STORE dùng chung.

## Migration và dữ liệu legacy

- Schema thêm enum `fulfillment_type_enum { DELIVERY, TAKEAWAY }` và field nullable trên `Order`.
- Migration cập nhật mọi row `order_type = ONLINE` thành `DELIVERY`.
- Constraint shape được tạo `NOT VALID`: PostgreSQL vẫn áp dụng constraint cho row mới/cập nhật, nhưng không giả định các row lịch sử đã có địa chỉ hợp lệ.
- Chưa chạy migration. Trước khi `VALIDATE CONSTRAINT`, phải audit và sửa các ONLINE legacy thiếu địa chỉ.
- `prisma format` và `prisma validate` thành công; Prisma Client v5.22.0 generate thành công.

## Gate đã xác minh

- Backend unit/mock: **21 test files, 76 tests passed**.
- Frontend: **14 test files, 20 tests passed**.
- Frontend lint: exit code 0; còn **30 warning legacy**, không có warning trong customer files Phase 2.
- Frontend production build: **2749 modules**, exit code 0, **1.75s**.
- JS chunk: **1,943.45 kB** (gzip **525.61 kB**); cảnh báo chunk lớn giữ lại cho Phase 10.

## Chưa xác minh runtime

- Không có `DATABASE_URL_TEST`, PostgreSQL local hoặc Docker khả dụng tại thời điểm chạy.
- Theo safety gate Phase 0, không chạy migration, integration suite hay API live trên database hiện tại.
- Vì vậy gate integration thật cho DELIVERY, TAKEAWAY, sai chủ address và sai role **chưa đạt bằng chứng runtime**. Các nhánh này hiện được chứng minh ở domain/service tests với Prisma transaction boundary mock.

## File Phase 2

- Backend: Prisma schema/migration, `src/domain/orderFulfillment.js`, order validation/service, fixture Sprint 12 và 10 test files mới.
- Frontend: checkout payload, module presentation fulfillment, cart/checkout/success/history/detail và 3 test files mới.
- Tài liệu: file này cùng CONTEXT, API, BUSINESS_LOGIC, PLAN_SPRINT12, FRONTEND_CONTEXT và planfe.

## Technical debt còn lại

- Constraint legacy chưa được validate và migration chưa được apply trên DB test.
- Integration/API tests cần PostgreSQL test cô lập.
- Error class thống nhất được giữ cho Phase 6; module fulfillment hiện dùng `Error` có `status`.
- Bundle vẫn là một chunk lớn; code splitting thuộc Phase 10.
