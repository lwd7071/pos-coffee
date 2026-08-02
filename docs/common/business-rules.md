# Quy tắc nghiệp vụ POS

> **Status:** Current
> **Ownership:** Common
> **Last verified:** 2026-08-02

## 1. Auth và quyền

- Đăng ký public luôn tạo USER.
- ADMIN quản lý master data, user/role, báo cáo và cấu hình PaymentAccount.
- STAFF vận hành POS, Order, bàn và nhập kho theo route policy.
- USER chỉ đọc/sửa Address và Order thuộc chính mình.
- Access token là JWT ngắn hạn; refresh session opaque nằm trong HttpOnly cookie.
- Account bị khóa/xóa hoặc đổi mật khẩu phải revoke session liên quan.
- Login, register, refresh và authenticated traffic có rate-limit scope riêng; cấu hình và response `429` xem tại [Backend API](../backend/api.md#auth-rate-limits).

## 2. Product public projection

- `GET /products` và `GET /products/:id` là public.
- Payload public không chứa `productIngredients`, recipe hoặc cost nội bộ.
- Recipe endpoint chỉ dành cho ADMIN/STAFF.

## 3. Fulfillment

- USER chỉ tạo `ONLINE` Order.
- `ONLINE + DELIVERY` bắt buộc address thuộc USER hiện tại; không nhận table.
- `ONLINE + TAKEAWAY` không nhận address hoặc table.
- STAFF/ADMIN tạo `IN_STORE` Order.
- IN_STORE có thể gắn một table thật hoặc `tableId:null` cho mang đi tại quầy.
- Sentinel frontend `counter` không bao giờ được gửi vào API.

## 4. Pricing và coupon

- Backend luôn đọc lại Product, price, availability và recipe; không tin total từ client.
- Coupon phải active, đúng thời gian, đạt min order value và còn usage limit.
- PERCENTAGE áp dụng `maxDiscount` nếu có.
- Mỗi customer dùng một coupon tối đa một lần; mỗi Order có tối đa một CouponUsage.
- Kiểm tra và tăng usage được thực hiện trong transaction với DB guard chống race.

## 5. Payment

- Payment methods: `CASH`, `BANKING`, `MOMO`, `VNPAY`.
- CASH cấm `paymentAccountId`.
- QR method bắt buộc `paymentAccountId`; account phải tồn tại, active, đúng type và có QR.
- `IN_STORE + CASH` hoàn tất ngay khi tạo.
- ONLINE CASH là COD và chờ nhân viên hoàn tất Order.
- Mọi QR Order bắt đầu PENDING và được xác nhận thủ công.
- Không có SDK, HMAC gateway, redirect, webhook, IPN hoặc callback tự động.
- Completion/cancellation phải idempotent; Income, Payment completion và stock deduction chỉ phát sinh một lần.

## 6. PaymentAccount

- ADMIN CRUD `CASH/BANKING/MOMO/VNPAY`.
- Public active-list chỉ trả QR types và projection không có field quản trị.
- Kích hoạt account QR mới deactivate account cùng type trong transaction; partial unique index bảo vệ invariant.
- Account đã dùng không được đổi thông tin nhận tiền, QR/type hoặc hard-delete.

## 7. Inventory và finance

- Inventory chỉ bị trừ khi Order chuyển sang COMPLETED.
- Nhu cầu Ingredient được tổng hợp trước khi conditional update trong transaction.
- COMPLETED Order không được chuyển sang CANCELLED.
- Completion tạo đúng một CashTransaction `INCOME` liên kết Order.
- CashTransaction thủ công và summary hỗ trợ đủ bốn payment methods.
- Backend cho STAFF xem/tạo Stock Import và xem Stock Adjustment, nhưng frontend hiện chỉ expose hai trang Stock cho ADMIN. Đây là chênh lệch UI/API đang được ghi nhận, chưa phải quyết định policy cuối cùng.

## 8. Table

- Order có bàn được tạo atomically với occupancy guard.
- Counter Order không đọc hoặc đổi trạng thái bất kỳ table nào.
- Không xóa table đang được sử dụng bởi luồng vận hành bị policy chặn.

## 9. Realtime

- Socket handshake bắt buộc access JWT hợp lệ.
- USER join `user:<id>`; STAFF/ADMIN join `staff`.
- Order event chỉ đến owner và staff room bằng DTO tối thiểu.
- USER khác không được nhận dữ liệu Order.
- Runtime hiện là authenticated server-push, không phải gateway callback hoặc workflow hai chiều.

## 10. Storage

- Multer chỉ parse multipart; Storage Module chịu trách nhiệm validate và lưu asset.
- Provider chọn bằng `STORAGE_PROVIDER=local|supabase`.
- Filename random, kiểm tra MIME/size/magic bytes và chống path traversal.
- Persistence failure phải cleanup asset vừa upload; provider cũ cần migration asset riêng khi chuyển provider.

## 11. Xóa dữ liệu

- User, Category, Product và Ingredient dùng soft delete theo service hiện hành.
- Address, Table, Coupon, Role và ExpenseCategory dùng hard delete khi không vi phạm FK/business guard.
- PaymentAccount đã được dùng bị FK/logic chặn hard delete.

## 12. Review

- Chỉ USER sở hữu Order (`order.customerId === authenticated user id`) được tạo Review.
- Chỉ Order ở trạng thái `COMPLETED` được review.
- Mỗi Order có tối đa một Review; unique constraint DB là guard cuối chống request đồng thời.
- Review là immutable trong runtime hiện hành: không có API sửa hoặc xóa.
- Không hỗ trợ anonymous/walk-in Review.
- Phân tích AI (Groq) không chạy khi tạo Review. ADMIN chủ động tạo Báo cáo AI từ tối đa 50 comment mới nhất trong khoảng ngày đã chọn; báo cáo chỉ trả tức thời và không lưu vào DB.
- Groq có timeout 15 giây, không retry. Thiếu comment thì không gọi Groq; lỗi/timeout không làm mất thống kê và endpoint vẫn trả HTTP 200 với cờ lỗi AI.
- API key Groq chỉ nằm ở backend environment, không đi vào frontend hoặc response.