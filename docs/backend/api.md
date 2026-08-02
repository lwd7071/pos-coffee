# POS Backend API Reference

> **Status:** Current
> **Ownership:** Backend
> **Base URL:** `/api/v1`
> **Last verified:** 2026-08-02

## Response contract

Mọi response dùng cùng key set:

```json
{
  success: true,
  message: string,
  data: {},
  errors: null,
  meta: null
}
```

Lỗi có `data:null`, `meta:null` và `errors:[{code,field,message}]`. Pagination nằm tại `meta.pagination`. Create endpoint trả `201`.

## Auth

| Method | Path | Access | Mô tả |
|---|---|---|---|
| POST | `/auth/register` | Public | Đăng ký USER |
| POST | `/auth/login` | Public | User + access token + refresh cookie |
| POST | `/auth/refresh` | Cookie | Rotate refresh session |
| POST | `/auth/refresh-token` | Cookie | Alias tương thích |
| POST | `/auth/logout` | Public/cookie | Revoke session, xóa cookie |
| GET | `/auth/me` | Authenticated | Hồ sơ hiện tại |

Access token gửi bằng Bearer header; opaque refresh token chỉ nằm trong HttpOnly cookie.

### Auth rate limits

| Scope | Route | Mặc định |
|---|---|---|
| Login | `POST /auth/login` | 10 request / 15 phút / IP |
| Register | `POST /auth/register` | 5 request / 1 giờ / IP |
| Refresh | `POST /auth/refresh`, `/auth/refresh-token` | 30 request / 15 phút / IP |
| Authenticated traffic | Các request qua auth middleware | 300 request / 1 phút / user |

Các giá trị được cấu hình bằng nhóm biến môi trường `AUTH_*_RATE_LIMIT` và `AUTH_*_RATE_WINDOW_SECONDS`. Khi vượt giới hạn, API trả `429` theo response contract chuẩn và header `Retry-After`; request được chấp nhận có `X-RateLimit-Remaining`.

## Catalog

| Method | Path | Access |
|---|---|---|
| GET | `/categories`, `/categories/:id` | Public |
| POST/PUT/DELETE | `/categories[/:id]` | ADMIN |
| GET | `/products`, `/products/:id` | Public |
| GET | `/products/:id/ingredients` | ADMIN, STAFF |
| POST/PUT/DELETE | `/products[/:id]` | ADMIN |
| PUT | `/products/:id/ingredients` | ADMIN |

Public Product không trả recipe, `productIngredients` hoặc cost nội bộ.

## Orders

| Method | Path | Access |
|---|---|---|
| GET | `/orders` | Authenticated; USER chỉ thấy Order của mình |
| POST | `/orders` | Authenticated, theo role/fulfillment rules |
| POST | `/orders/:id/review` | USER; owner của Order |
| GET | `/orders/:id` | Authenticated, có ownership check |
| PATCH | `/orders/:id/status` | ADMIN, STAFF |
| GET | `/orders/:id/history` | ADMIN, STAFF |

- `CASH` cấm `paymentAccountId`.
- `BANKING/MOMO/VNPAY` bắt buộc active PaymentAccount đúng type và có QR.
- `IN_STORE` cấm fulfillment; `tableId` là số nguyên dương hoặc `null`.
- `ONLINE + DELIVERY` bắt buộc address thuộc USER, cấm table.
- `ONLINE + TAKEAWAY` cấm address và table.
- `GET /orders` trả thêm projection `review:{id,rating,comment,createdAt}` hoặc `review:null`; endpoint này không trả `aiSentiment`/`aiSummary`.
- Order detail include `payments[].paymentAccount` đã ghim.
- `IN_STORE + CASH` hoàn tất đồng bộ; QR payment bắt đầu PENDING và được STAFF/ADMIN xác nhận thủ công.
- `ONLINE + CASH` là COD: Order và Payment bắt đầu PENDING, sau đó STAFF/ADMIN hoàn tất thủ công.


### Tạo Review cho Order

`POST /orders/:id/review` chỉ dành cho USER sở hữu Order đã `COMPLETED`. Body chỉ nhận `rating` và `comment`; field lạ bị từ chối.

```json
{
  "rating": "SATISFIED",
  "comment": "Cà phê ngon và phục vụ nhanh."
}
```

`rating` bắt buộc thuộc `SATISFIED | NEUTRAL | UNSATISFIED`; `comment` là chuỗi tùy chọn, tối đa 500 ký tự. Response `201` trả projection không có AI fields:

```json
{
  "success": true,
  "message": "Tạo đánh giá thành công.",
  "data": {
    "id": 8,
    "orderId": 12,
    "customerId": 41,
    "rating": "SATISFIED",
    "comment": "Cà phê ngon và phục vụ nhanh.",
    "createdAt": "2026-08-02T03:00:00.000Z"
  },
  "errors": null,
  "meta": null
}
```

| Status | Trường hợp |
|---:|---|
| 400 | ID/body/rating/comment không hợp lệ hoặc có field lạ |
| 401 | Thiếu/sai JWT |
| 403 | Không có role USER hoặc không sở hữu Order |
| 404 | Order không tồn tại |
| 409 | Order chưa COMPLETED hoặc đã có Review |

Review được lưu trực tiếp không qua phân tích AI tại thời điểm tạo.

## Admin Reviews

| Method | Path | Access | Query |
|---|---|---|---|
| GET | `/admin/reviews` | ADMIN | `rating`, `startDate`, `endDate`, `page`, `limit` |
| GET | `/admin/reviews/analytics` | ADMIN | `startDate`, `endDate`, `generateReport` |

`startDate/endDate` chỉ nhận `YYYY-MM-DD`; full ISO timestamp bị từ chối. Backend dựng khoảng ngày theo UTC+7 (`00:00:00+07:00` đến `23:59:59+07:00`). `endDate` không được trước `startDate`.

List sort `createdAt desc`, không trả AI fields và đặt pagination tại `meta.pagination`:

```json
{
  "success": true,
  "message": "Lấy danh sách đánh giá thành công.",
  "data": [{
    "id": 8,
    "orderId": 12,
    "customerId": 41,
    "rating": "SATISFIED",
    "comment": "Cà phê ngon.",
    "createdAt": "2026-08-02T03:00:00.000Z",
    "order": { "id": 12, "orderCode": "ORD-12" },
    "customer": { "id": 41, "name": "Lan", "email": "lan@example.com" }
  }],
  "errors": null,
  "meta": { "pagination": { "page": 1, "limit": 10, "total": 1, "totalPages": 1 } }
}
```

Analytics trả một tổng quan cho toàn khoảng, không nhận `period`, `rating` hoặc pagination và không tạo bucket. Không có `generateReport=true` thì endpoint không gọi Groq. Khi flag bằng `true`, endpoint lấy tối đa 50 comment mới nhất trong khoảng thời gian và trả thêm `aiReport`, `aiReportError`, `aiReportMeta`:

```json
{
  "success": true,
  "message": "Lấy thống kê đánh giá thành công.",
  "data": {
    "total": 5,
    "counts": { "SATISFIED": 3, "NEUTRAL": 1, "UNSATISFIED": 1 },
    "percentages": { "SATISFIED": 60, "NEUTRAL": 20, "UNSATISFIED": 20 },
    "aiReport": {
      "summary": "Tóm tắt đánh giá",
      "strengths": ["Ngon"],
      "weaknesses": ["Dở"],
      "recommendation": "Cải thiện"
    },
    "aiReportError": false,
    "aiReportMeta": { "sampleSize": 5, "sampleLimit": 50 }
  },
  "errors": null,
  "meta": null
}
```

Dataset rỗng trả `0` cho total, ba count và ba percentage; không trả `NaN`. Nếu không có comment bằng chữ, Groq không được gọi và trả `aiReport:null`, `aiReportError:false`. Lỗi/timeout Groq vẫn trả HTTP 200 với thống kê, `aiReport:null`, `aiReportError:true`. Hai endpoint đều trả `401` khi thiếu/sai JWT, `403` khi không phải ADMIN và `400` khi query không hợp lệ hoặc có field ngoài contract.

## Payment Accounts

| Method | Path | Access |
|---|---|---|
| GET | `/payment-accounts/active` | Public |
| GET | `/payment-accounts` | ADMIN |
| POST | `/payment-accounts` | ADMIN, multipart |
| PUT | `/payment-accounts/:id` | ADMIN, multipart |
| DELETE | `/payment-accounts/:id` | ADMIN |

`GET /active` trả array; optional query `type` chỉ nhận `BANKING/MOMO/VNPAY`. Không truyền type sẽ trả các QR account active và không trả CASH.

Admin CRUD/filter hỗ trợ `CASH/BANKING/MOMO/VNPAY`. QR type bắt buộc ảnh khi tạo. Account đã được Payment sử dụng chỉ được đổi `isActive`.

## Tables, addresses và coupons

| Module | Endpoints | Access |
|---|---|---|
| Tables | `GET /tables`, `PATCH /tables/:id/status` | ADMIN, STAFF |
| Tables | `POST/PUT/DELETE /tables[/:id]` | ADMIN |
| Addresses | `GET/POST /addresses`, `PUT/DELETE /addresses/:id`, `PATCH /addresses/:id/default` | Owner |
| Coupons | `GET/POST /coupons`, `PUT/DELETE /coupons/:id` | ADMIN |
| Coupon validation | `POST /coupons/validate` | Authenticated |

Counter Order gửi `orderType=IN_STORE` và `tableId=null`; sentinel frontend `counter` không được gửi vào API.

## Users và roles

| Endpoints | Access |
|---|---|
| `GET/POST /users`, `GET/PUT/DELETE /users/:id` | ADMIN |
| `POST /users/:id/roles` | ADMIN |
| `GET/POST /roles`, `PUT /roles/:id` | ADMIN |

## Inventory, cash và dashboard

| Module | Endpoints | Access |
|---|---|---|
| Ingredients | `GET /ingredients`, `GET /ingredients/low-stock` | ADMIN, STAFF |
| Ingredients | `POST/PUT/DELETE /ingredients[/:id]` | ADMIN |
| Stock imports | `GET/POST /stock/imports` | ADMIN, STAFF |
| Stock adjustments | `GET /stock/adjustments` | ADMIN, STAFF |
| Stock adjustments | `POST /stock/adjustments` | ADMIN |
| Expense categories | `GET /cash-transactions/expense-categories` | ADMIN, STAFF |
| Expense categories | `POST /cash-transactions/expense-categories` | ADMIN |
| Cash ledger | `GET/POST /cash-transactions`, `GET /cash-transactions/summary` | ADMIN |
| Dashboard | `/dashboard/overview`, `/revenue`, `/top-products`, `/order-stats` | ADMIN |

CashTransaction create/filter/summary hỗ trợ đủ bốn payment methods.

## Health và thành phần đã loại bỏ

- `GET /` trả health response chuẩn.
- Joi, 404 và global error middleware dùng chung response contract.
- Không có `/payments/momo/*`, AIO, QuickPay, redirect, webhook/IPN, gateway SDK, HMAC signing hoặc outbound request đến MoMo/VNPay.
