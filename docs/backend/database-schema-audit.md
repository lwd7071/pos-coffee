# Audit `schema.postgresql.sql` với code hiện tại

> **Status:** Current
> **Ownership:** Backend / Database
> **Last verified:** 2026-08-02

## Kết luận

`schema.postgresql.sql` đang đồng bộ với persistence contract được tạo bởi `prisma/schema.prisma` và sáu migration hiện có.

| Hạng mục | Kết quả |
|---|---:|
| Application tables | 21 |
| PostgreSQL enums | 12 |
| Prisma migrations | 6 |
| Legacy `payment_transactions` | Đã loại bỏ |

## Invariant đã đối chiếu

- `orders.fulfillment_type` dùng enum `DELIVERY`/`TAKEAWAY`.
- `orders_fulfillment_shape_check` bảo vệ ba shape hợp lệ: `IN_STORE`, `ONLINE + DELIVERY`, `ONLINE + TAKEAWAY`.
- `payments.order_id` có guard một Payment trên mỗi Order.
- `payments.payment_account_id` nullable, FK `RESTRICT` tới `payment_accounts`.
- `uq_payment_accounts_active_qr_type` bảo đảm tối đa một account active cho mỗi `BANKING`, `MOMO`, `VNPAY`.
- CouponUsage và CashTransaction có các unique guard chống side effect lặp.
- `reviews.order_id` unique bảo đảm một Review trên mỗi Order; FK Order/User dùng `RESTRICT`.
- `idx_reviews_rating_created_at` và `idx_reviews_created_at` phục vụ list/filter ADMIN.
- Các index phục vụ Order, Payment, CashTransaction, Product recipe và Stock query đều có trong snapshot.

## Chuỗi migration

1. `20260723000000_baseline_existing_schema`
2. `20260723223000_add_order_fulfillment_type`
3. `20260724105000_order_integrity_guards`
4. `20260726161000_static_qr_payment_accounts`
5. `20260802041658_add_reviews`
6. `20260802145400_drop_review_ai_columns`

Baseline mô tả schema trước bốn migration nâng cấp. Khi đánh giá trạng thái cuối phải xét cả sáu migration, không so snapshot chỉ với baseline.

## Bằng chứng kiểm tra

```text
npx prisma validate
The schema at prisma\schema.prisma is valid
Exit code: 0
```

```text
Test Files  2 passed (2)
Tests       11 passed (11)
Exit code   0
```

Focused suites:

- `tests/schemaPostgresqlSnapshot.test.js`
- `tests/schemaIntegrity.test.js`

## Cách sử dụng an toàn

`schema.postgresql.sql` bắt đầu bằng `DROP TABLE ... CASCADE` và `DROP TYPE ... CASCADE`. Đây là snapshot để dựng lại database rỗng, không phải migration deploy và không được chạy trên database đang có dữ liệu.

Đối với database hiện hữu:

```powershell
npx prisma migrate status
npx prisma migrate deploy
```

Không dùng `prisma db push` hoặc `prisma migrate reset` trên production.
