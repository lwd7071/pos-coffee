# Domain model

> **Status:** Current
> **Ownership:** Common
> **Last verified:** 2026-08-02

## Aggregate và quan hệ chính

### Identity

- `User` có nhiều `Role` thông qua `UserRole`.
- Role runtime: `ADMIN`, `STAFF`, `USER`.
- USER sở hữu `Address` và các ONLINE Order của chính mình.

### Catalog và inventory

- `Category` nhóm `Product`.
- `ProductIngredient` liên kết Product với Ingredient và định lượng recipe.
- `StockImport` tăng tồn kho; `StockAdjustment` điều chỉnh có lý do.
- Khi Order hoàn tất, Order Intake bulk-load recipe, tổng hợp nhu cầu và trừ tồn kho trong transaction.

### Order

```text
Order
├── OrderItem[]
├── OrderStatusHistory[]
├── Payment (tối đa một)
├── CouponUsage (tối đa một theo Order)
├── CashTransaction INCOME (tối đa một effect theo loại/reference)
└── Review (tối đa một)
```

Order có hai chiều phân loại độc lập:

- `orderCode`: mã nghiệp vụ duy nhất dùng để hiển thị và tìm kiếm Order.
- `staffId`: nullable reference tới nhân viên xử lý Order; ONLINE Order có thể chưa được gán Staff khi mới tạo.
- `orderType`: `IN_STORE | ONLINE`.
- `fulfillmentType`: chỉ dùng cho ONLINE, gồm `DELIVERY | TAKEAWAY`.

Shape hợp lệ:

| Shape | tableId | addressId | fulfillmentType |
|---|---:|---:|---|
| IN_STORE tại bàn | Có | null | null |
| IN_STORE mang đi tại quầy | null | null | null |
| ONLINE DELIVERY | null | Có | DELIVERY |
| ONLINE TAKEAWAY | null | null | TAKEAWAY |


### Review

- `Review.orderId` unique và bắt buộc: một Order có tối đa một Review.
- `Review.customerId` bắt buộc, FK tới `User`; reverse relations là `Order.review` và `User.reviewsAsCustomer`.
- Cả hai FK dùng `RESTRICT`; xóa Order/User đang được Review tham chiếu không cascade Review.
- Rating dùng application enum `ReviewRating`, map xuống PostgreSQL enum `review_rating_enum`: `SATISFIED`, `NEUTRAL`, `UNSATISFIED`.
- `comment` optional, tối đa 500 ký tự ở API boundary.
- Review không có lifecycle update/delete trong runtime hiện hành.
- Báo cáo AI là dữ liệu tổng hợp tức thời từ Analytics; không phải field của Review và không được persist.

### Payment

- `Payment.orderId` có unique guard: một Order chỉ có một Payment.
- `CASH` không gắn PaymentAccount.
- `BANKING`, `MOMO`, `VNPAY` bắt buộc gắn active PaymentAccount đúng type và có QR.
- `Payment.paymentAccountId` giữ đúng tài khoản đã hiển thị lúc checkout, kể cả khi active account thay đổi về sau.
- QR Payment bắt đầu `PENDING`; STAFF/ADMIN xác nhận thủ công qua Order status transition.



### PaymentAccount


| Type | accountNumber | bankName | qrImageUrl |
|---|---|---|---|
| CASH | null | null | null |
| BANKING | Số tài khoản | Bắt buộc | Bắt buộc |
| MOMO | SĐT 10–11 số | null | Bắt buộc |
| VNPAY | SĐT 10–11 số | null | Bắt buộc |

- Mỗi QR type có tối đa một account active.
- Account đã được Payment tham chiếu chỉ được activate/deactivate; không được đổi receiver fields, QR/type hoặc hard-delete.
- Payment lịch sử có thể có `paymentAccountId:null`.

## Trạng thái

- Order: `PENDING`, `PROCESSING`, `COMPLETED`, `CANCELLED`.
- Payment: `PENDING`, `COMPLETED`, `FAILED`.
- Table: `AVAILABLE`, `OCCUPIED`, `RESERVED` trong schema; runtime constants/UI phải dùng theo validation hiện hành.
- Product: `ACTIVE`, `OUT_OF_STOCK`, `DISCONTINUED`.

## Thành phần đã loại bỏ

`PaymentTransaction`, MoMo AIO, QuickPay, redirect và IPN không còn model/route/service runtime. Các mô tả này chỉ có giá trị lịch sử trong `docs/history/`.
