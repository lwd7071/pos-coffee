# Phase 5 — Order Integrity & Concurrency

> **Status:** Historical
> **Primary ownership:** Backend
> **Cross-stack impact:** Yes
> **Current reference:** [Current documentation](../../../README.md)
> Metrics, limits, and conclusions below are historical snapshots. Current documentation takes precedence.

**Trạng thái:** Hoàn tất ngày 2026-07-24; Phase 6 kế tiếp cũng đã hoàn tất. Xem [Phase 6 Query Locality](./phase-06-query-locality.md).

## 1. Kết quả

- Order transition dùng conditional state claim; chỉ một transaction được chạy Payment, Income, inventory và history side effects.
- Retry `COMPLETED`/`CANCELLED` cùng target là idempotent.
- Coupon global usage dùng conditional increment, không còn read-then-increment race.
- CouponUsage, Payment và Order Income có unique guards trong schema/migration.
- Table occupancy giữ conditional claim; Table delete/status dùng conditional mutation để loại TOCTOU.
- Bổ sung indexes cho customer/order/status/time query shapes.
- Xóa `PaymentTransaction` vì MoMo routes/implementation đã bị loại bỏ và không còn writer.
- Deepen Order intake Module: Interface chỉ còn `create` và `transition`; Order reads chuyển sang Order query Module.

## 2. RED → GREEN

### Concurrent Order completion

Before:

```js
await tx.order.update({
  where: { id },
  data: { status }
});
```

RED:

```text
20 concurrent COMPLETED requests
expected incomeCount 1
received incomeCount 20
```

After:

```js
const claimed = await tx.order.updateMany({
  where: { id, status: oldStatus },
  data: { status: targetStatus }
});
```

Side effects chỉ chạy khi `claimed.count === 1`. Retry cùng final target đọc state mới và trả thành công mà không tạo side effect lần hai.

### Coupon cuối cùng

Before: mọi transaction cùng đọc `usedCount = 0`, rồi mỗi transaction tự increment.

RED:

```text
20 concurrent requests with usageLimit=1
expected fulfilled length 1
received fulfilled length 20
```

After: `coupon.updateMany` claim lượt dùng theo `usedCount < usageLimit`; đúng một Order/CouponUsage được tạo.

### Table delete/status

Before: cả delete và status update đều đọc Table `AVAILABLE`, sau đó cùng thành công.

RED:

```text
expected one fulfilled mutation
received two fulfilled mutations
```

After: `deleteMany` và `updateMany` đều kèm expected status. Chỉ delete hoặc occupy thắng.

## 3. Stress evidence

| Race | Attempts | Winner/effect |
|---|---:|---|
| Order → COMPLETED | 20 | 1 Income, 1 History, 1 Payment completion, 1 inventory deduction |
| Order → CANCELLED | 20 | 1 History, 1 Payment failure, 1 Table release, 1 Coupon release |
| Coupon `usageLimit=1` | 20 | 1 Order, 1 CouponUsage, `usedCount=1` |
| Same AVAILABLE Table | 20 | 1 Order occupies Table |
| Table delete vs occupy | 2 competing mutations | exactly 1 succeeds |

Các stress tests dùng in-memory persistence Adapter ở Prisma seam; không chạm database hiện tại.

## 4. Persistence migration

Migration `20260724105000_order_integrity_guards`:

- Chạy preflight và fail rõ ràng nếu legacy data có duplicate.
- Unique `(coupon_id, user_id)` và unique `order_id` trên CouponUsage.
- Unique `order_id` trên Payment.
- Unique `(order_id, type, reference_type)` trên CashTransaction.
- Index Order theo `(customer_id, created_at)`, `(status, created_at)` và `(order_type, status, created_at)`.
- Drop `payment_transactions`.

Migration chưa được apply vì không có `DATABASE_URL_TEST` cô lập. `prisma validate` đã xác minh schema hợp lệ.

## 5. Architecture before/after

Before:

```text
orderController
  └─ orderService: reads + create + transition + pricing + coupon
                   + fulfillment + payment + inventory + history
```

After:

```text
orderController
  ├─ Order query Module: getOrders, getOrderById
  └─ Order intake Module Interface: create, transition
       └─ implementation hides pricing, coupon, fulfillment,
          payment, inventory, history and concurrency guards
```

Deletion test: xóa Order intake Module sẽ làm toàn bộ complexity mutation quay lại controller/callers, nên Module này tạo Depth, Leverage và Locality; đây không phải pass-through.

## 6. Gate thật

```text
Prisma schema validate
The schema at prisma/schema.prisma is valid

Backend npm test
Test Files 32 passed (32)
Tests 113 passed (113)
Duration 4.31s

Frontend npm test
Test Files 14 passed (14)
Tests 20 passed (20)
Duration 17.95s

Frontend npm run lint
Exit code 0
30 warning legacy; không có warning Phase 5

Frontend npm run build
2749 modules transformed
JS 1,943.04 kB (gzip 525.56 kB)
built in 1.74s
```

## 7. Giới hạn còn lại

- Chưa apply migration hoặc chạy integration trên PostgreSQL test.
- Query count/N+1 của inventory deduction đã được xử lý và khóa bằng query-budget test ở Phase 6.
- Plain-object operational errors đã được thay bằng Error Module chung ở Phase 6.
- Socket room scoping và shared authorization policy thuộc Phase 9.
