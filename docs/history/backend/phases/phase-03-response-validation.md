# Phase 3 — Response contract và request validation

> **Status:** Historical
> **Primary ownership:** Backend
> **Cross-stack impact:** Yes
> **Current reference:** [Current documentation](../../../README.md)
> Metrics, limits, and conclusions below are historical snapshots. Current documentation takes precedence.

Trạng thái: **hoàn tất implementation và kiểm thử không cần DB trong workspace; DB-dependent API paths chưa xác minh runtime**.

Ngày xác minh: 2026-07-24 (Asia/Saigon).

## Before → After

| Trước Phase 3 | Sau Phase 3 |
| --- | --- |
| Success thường chỉ có `success/message/data`; health có hai key. | Mọi success đi qua Response module và luôn có `success/message/data/errors/meta`. |
| Error, auth, validation, 404 và global error dùng nhiều shape khác nhau. | Tất cả dùng cùng error contract; `data` và `meta` là `null`, `errors` là array có `code/field/message`. |
| Pagination nằm ở top-level `pagination`. | Pagination chỉ nằm trong `meta.pagination`. |
| Joi gộp nhiều lỗi thành một chuỗi và âm thầm loại field lạ. | Mỗi Joi detail thành một structured error; field lạ bị từ chối. |
| Params ID và nhiều query chưa có schema; update `{}` được chấp nhận. | Shared ID/pagination/date-range schemas, query schemas theo module và non-empty update guard được gắn tại routes. |
| Frontend hooks dùng fallback `response.data || response`. | Hooks đọc trực tiếp `response.data` theo contract duy nhất. |

## Contract

Success:

```json
{
  "success": true,
  "message": "string",
  "data": {},
  "errors": null,
  "meta": null
}
```

Error:

```json
{
  "success": false,
  "message": "Dữ liệu không hợp lệ.",
  "data": null,
  "errors": [
    {
      "code": "VALIDATION_ERROR",
      "field": "email",
      "message": "Email không được để trống."
    }
  ],
  "meta": null
}
```

Paginated success dùng `meta: { "pagination": { "page", "limit", "total", "totalPages" } }`.

## Tracer bullets RED → GREEN

1. Health RED vì chỉ có hai key; GREEN qua `successResponse`.
2. Unknown route RED vì 404 tự format; GREEN qua `errorResponse` với `ROUTE_NOT_FOUND`.
3. Login body rỗng RED vì Joi errors bị nối chuỗi; GREEN với errors theo từng field.
4. Category ID sai RED vì controller tự parse và trả generic error; GREEN với shared `idParamSchema`.
5. Query validation RED vì module chưa tồn tại; GREEN với pagination/filter schemas và unknown-field rejection.
6. Update `{}` RED vì schema chấp nhận; GREEN với `nonEmptyUpdate`.
7. Auth 401 RED dùng generic code; GREEN với stable code suy ra từ HTTP status.
8. Success payload `undefined` RED làm JSON mất key `data`; GREEN khi normalize thành `null`.

## Phạm vi validation

- Body schemas: auth, CRUD, order, stock, cash, payment account, product recipe và status transitions.
- Params: mọi route `/:id` đang đăng ký dùng shared positive-integer schema.
- Query: category/product/user/order lists, dashboard, cash summary và payment account filters.
- GET endpoints không nhận query dùng empty-query schema tại các module nghiệp vụ tương ứng.
- Update schemas của address/category/coupon/ingredient/payment account/product/role/table/user cấm body rỗng.

## Gate đã xác minh

- Backend unit/mock/HTTP contract: **25 test files, 88 tests passed**.
- Contract tests gọi HTTP thật cho health, 404, Joi body, ID params, query, auth 401 và global JSON parser error.
- Boundary test xác nhận controller/middleware không format JSON trực tiếp.
- Frontend: **14 test files, 20 tests passed**.
- Frontend lint: exit code 0; còn **30 warning legacy**, không có warning mới từ response-contract migration.
- Frontend production build: **2749 modules**, exit code 0, **1.52s**.
- JS chunk: **1,943.04 kB** (gzip **525.56 kB**); cảnh báo chunk lớn giữ cho Phase 10.

## Chưa xác minh runtime

- Không chạy DB integration/API live vì chưa có PostgreSQL test cô lập.
- Success/error paths cần persistence của từng CRUD module chưa được gọi live trong phase này.
- Migration Phase 2 vẫn chưa apply.
- Error class thống nhất cho service/domain được giữ cho Phase 6; Response module hiện normalize cả `Error` và plain service errors.

## File chính

- Backend: Response utility; error/validation middleware; common/query schemas; toàn bộ route modules; update validation schemas; 4 test files mới.
- Frontend: 11 React Query hook files chuyển sang contract duy nhất.
- Tài liệu: file này cùng CONTEXT, API, BUSINESS_LOGIC, PLAN_SPRINT12, FRONTEND_CONTEXT và planfe.
