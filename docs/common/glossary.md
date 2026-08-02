# Thuật ngữ hệ thống POS

> **Status:** Current
> **Ownership:** Common
> **Last verified:** 2026-07-29

| Thuật ngữ | Nghĩa thống nhất |
|---|---|
| **Order** | Đơn hàng. Không dùng “Cart” hoặc “Bill” để chỉ bản ghi đã được tạo trên backend. |
| **Order Intake** | Module nhận đơn, xác minh giá/coupon/fulfillment/payment và tạo Order atomically. |
| **IN_STORE** | Order do STAFF/ADMIN tạo tại POS. Có thể gắn bàn hoặc không gắn bàn. |
| **Counter Order** | `IN_STORE + tableId:null`; UI gọi “Mang đi tại quầy”. Không phải `ONLINE + TAKEAWAY`. |
| **ONLINE** | Order do USER tạo qua Customer Checkout. |
| **DELIVERY** | Fulfillment của ONLINE Order, bắt buộc địa chỉ thuộc customer. |
| **TAKEAWAY** | Fulfillment của ONLINE Order, không nhận address hoặc table. |
| **Payment** | Bản ghi 1-1 với Order, lưu method, status và PaymentAccount được ghim nếu là QR payment. |
| **PaymentAccount** | Tài khoản nhận tiền/quỹ do ADMIN quản lý. QR account gồm BANKING, MOMO và VNPAY. |
| **Static QR payment** | Khách quét ảnh QR tĩnh và chuyển tiền thủ công; hệ thống không gọi payment gateway. |
| **Manual confirmation** | STAFF/ADMIN kiểm tra tiền bên ngoài rồi chuyển Order sang COMPLETED. |
| **CashTransaction** | Sổ thu/chi thực tế. Order COMPLETED tạo đúng một INCOME effect. |
| **CouponUsage** | Dấu vết sử dụng coupon, có guard theo customer và Order. |
| **Public Product Projection** | DTO public không chứa recipe, ingredient hoặc cost nội bộ. |
| **Auth Session** | Refresh session opaque, được lưu qua Memory hoặc Redis adapter. |
| **Access Policy** | Policy RBAC/ownership dùng chung cho HTTP và Socket.IO. |
| **Storage Module** | Interface upload/delete/public URL với Local và Supabase adapter. |
| **Realtime Delivery** | Socket.IO server-push có xác thực, room `user:<id>` và `staff`. |

## Thuật ngữ lịch sử

- **PaymentTransaction**: model log gateway cũ, đã bị loại bỏ khỏi Prisma và database hiện hành.
- **MoMo AIO**, **QuickPay**, **IPN**: luồng gateway lịch sử, không phải capability runtime.
- `MOMO` và `VNPAY` trong runtime hiện tại chỉ là type của PaymentAccount QR tĩnh.

## Tránh dùng

- Không gọi Counter Order là TAKEAWAY nếu `orderType = IN_STORE`.
- Không gọi static QR là gateway integration hoặc thanh toán tự động.
- Không gọi Socket.IO hiện tại là two-way workflow; source chỉ triển khai authenticated server-push.
