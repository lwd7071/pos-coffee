# Phase 4 Review - Orders & Payments (Đơn hàng & Thanh toán)

> **Status:** Historical
> **Primary ownership:** Backend
> **Cross-stack impact:** Yes
> **Current reference:** [Current documentation](../../../README.md)
> Metrics, limits, and conclusions below are historical snapshots. Current documentation takes precedence.

> **Superseded payment implementation:** MoMo AIO, QuickPay, IPN, `PaymentTransaction`, `momoService` và các gateway routes bên dưới đã bị loại khỏi runtime. Contract hiện hành dùng QR tĩnh `BANKING/MOMO/VNPAY` qua PaymentAccount và STAFF/ADMIN xác nhận thủ công; xem [Business rules](../../../common/business-rules.md#5-payment).

Đánh giá tiến độ triển khai và nghiệm thu toàn bộ Phase 4 bao gồm: Nghiệp vụ Đơn hàng (Orders), tích hợp cổng thanh toán MoMo (Payments), Quản lý Bàn ăn (Tables), Mã giảm giá (Coupons), và Địa chỉ khách hàng (Addresses).

---

## 1. Các file đã tạo / chỉnh sửa

### Cơ sở dữ liệu & Cấu hình
- `prisma/schema.prisma`:
  - Đồng bộ thành công thực thể `PaymentTransaction` dùng làm log đối soát thanh toán MoMo.

### Nghiệp vụ & Dữ liệu (Services)
- `src/services/momoService.js`: Cổng thanh toán MoMo online (AIO) và thanh toán tại quầy bằng quét mã khách hàng (QuickPay).
- `src/services/paymentService.js`: Xác thực chữ ký số IPN MoMo và thực thi atomic transaction khi thanh toán thành công.
- `src/services/tableService.js` [NEW]: CRUD bàn ăn, tự động kiểm tra trạng thái và đơn hàng chưa hoàn thành trước khi cho phép xóa.
- `src/services/couponService.js` [NEW]: CRUD coupon, tính toán giá trị chiết khấu, kiểm tra hạn dùng, giới hạn dùng hệ thống và giới hạn cá nhân.
- `src/services/addressService.js` [NEW]: CRUD địa chỉ giao hàng, tự động chuẩn hóa địa chỉ mặc định duy nhất (`isDefault`).
- `src/services/orderService.js` [NEW]: Tiếp nhận tạo đơn hàng, tự động hóa phân vai (Staff/Customer), validate các ràng buộc, trừ kho nguyên liệu và ghi nhận dòng tiền khi hoàn tất đơn.

### Controllers & Routes
- `src/controllers/momoController.js` & `src/routes/paymentRoutes.js`: Quản lý giao dịch MoMo.
- `src/controllers/tableController.js` & `src/routes/tableRoutes.js` [NEW]: API cho bàn ăn.
- `src/controllers/couponController.js` & `src/routes/couponRoutes.js` [NEW]: API cho mã giảm giá.
- `src/controllers/addressController.js` & `src/routes/addressRoutes.js` [NEW]: API cho địa chỉ nhận hàng.
- `src/controllers/orderController.js` & `src/routes/orderRoutes.js` [NEW]: API cho đơn hàng và lịch sử đơn.
- `src/routes/index.js`: Đăng ký toàn bộ các endpoint mới vào hệ thống định tuyến `/api/v1`.

### Validations (Joi schemas) [NEW]
- `src/validations/tableValidation.js`
- `src/validations/couponValidation.js`
- `src/validations/addressValidation.js`
- `src/validations/orderValidation.js`

### Utils & Kiểm thử (Tests)
- `src/utils/orderCode.js`: Sinh mã đơn hàng ngẫu nhiên bảo mật dạng `ORD-YYYYMMDD-[6 Hằng số Hex]`.
- `tests/tableService.test.js` [NEW]: Unit tests cho bàn ăn.
- `tests/couponService.test.js` [NEW]: Unit tests cho mã giảm giá.
- `tests/addressService.test.js` [NEW]: Unit tests cho địa chỉ giao hàng.
- `tests/orderService.test.js` [NEW]: Unit tests cho tạo đơn và đổi trạng thái.

---

## 2. Các nghiệp vụ cốt lõi đã hoàn thành

### Nghiệp vụ Đơn hàng & Thanh toán
1. **Tạo đơn hàng trong transaction**:
   - Hỗ trợ tạo đơn trực tiếp tại quầy (`IN_STORE`) và trực tuyến (`ONLINE`).
   - Kiểm tra bàn trống và chuyển trạng thái sang `OCCUPIED` đối với đơn ăn tại quán.
   - Ràng buộc bắt buộc có địa chỉ giao hàng đối với đơn trực tuyến.
   - Validate coupon, trừ trực tiếp số tiền chiết khấu từ `subtotal` ra `total`.
2. **Khấu trừ tồn kho nguyên liệu**:
   - Kho nguyên liệu chỉ bị khấu trừ khi trạng thái đơn đổi sang `COMPLETED`.
   - Với đơn `IN_STORE` thanh toán tiền mặt (`CASH`), đơn sẽ tự động hoàn tất và trừ kho ngay lập tức lúc tạo đơn.
3. **Cập nhật trạng thái đơn hàng**:
   - Cho phép cập nhật trạng thái đơn theo luồng hợp lệ: `PENDING` -> `PROCESSING` -> `COMPLETED`/`CANCELLED`.
   - Ngăn chặn hoàn toàn việc thay đổi trạng thái khi đơn đã `COMPLETED` hoặc `CANCELLED` để bảo toàn tính nhất quán dữ liệu.
   - Khi chuyển sang `CANCELLED`: Tự động giải phóng bàn ăn về `AVAILABLE`, hoàn trả lượt dùng coupon cho khách hàng, và hủy giao dịch thanh toán chờ.
4. **Dòng tiền**:
   - Tự động tạo bản ghi giao dịch thu nhập (`INCOME`) trong `cash_transactions` khi đơn hàng đổi sang `COMPLETED` để khớp sổ quỹ tài chính.

### Nghiệp vụ Mã giảm giá (Coupon)
- Hỗ trợ loại giảm giá cố định (`FIXED`) và phần trăm (`PERCENTAGE`).
- Hạn chế số lần sử dụng của coupon: giới hạn trên toàn hệ thống (`usageLimit`) và giới hạn mỗi khách hàng chỉ dùng 1 lần (`coupon_usages`).
- **An toàn concurrency**: Logic xác thực coupon và tăng lượt dùng (`usedCount`) được di chuyển vào bên trong transaction để tránh race condition khi nhiều người dùng cùng áp dụng mã đồng thời.

---

## 3. Kết quả kiểm tra & Kiểm thử (Verification)

- Toàn bộ **36 unit test cases** trên **7 file kiểm thử** đã **PASS 100%** thông qua Vitest.
- Đã khắc phục triệt để 8 lỗi phát hiện trong quá trình review bao gồm các lỗi nghiêm trọng về ReferenceError của customerId, va chạm mã đơn hàng `orderCode`, nguy cơ trừ trùng lặp kho và race condition của coupon.
- Tích hợp thành công Socket.IO để phát sự kiện realtime `order:new` và `order:statusUpdated`.

---

## 4. Kế hoạch cho Phase tiếp theo (Phase 5)

Phase tiếp theo sẽ chuyển trọng tâm sang quản lý kho và tài chính vận hành dã chiến ngoài đơn:
1. **Quản lý Nguyên liệu (Ingredients)**: CRUD nguyên liệu, thiết lập hạn mức cảnh báo tồn kho tối thiểu (`minStock`).
2. **Nhập kho (Stock Import)**: API tiếp nhận nhập hàng từ nhà cung cấp, cập nhật giá vốn trung bình (`costPerUnit`), cộng dồn tồn kho nguyên liệu.
3. **Kiểm kho & Điều chỉnh (Stock Adjustment)**: Ghi nhận chênh lệch hao hụt thực tế, điều chỉnh tồn kho nguyên liệu.
4. **Quản lý thu chi vận hành (Cash Transactions)**: Ghi nhận dòng tiền thu/chi khác ngoài đơn hàng (Ví dụ: chi tiền nhập hàng, chi tiền điện nước, chi lương nhân viên).
