# Phase 5 Review - Inventory & Finance (Kho hàng & Tài chính)

> **Status:** Historical
> **Primary ownership:** Backend
> **Cross-stack impact:** Yes
> **Current reference:** [Current documentation](../../../README.md)
> Metrics, limits, and conclusions below are historical snapshots. Current documentation takes precedence.

Đánh giá tiến độ triển khai và nghiệm thu toàn bộ Phase 5 bao gồm: Quản lý Nguyên liệu (Ingredients), kiểm soát Kho hàng (Stock Imports & Adjustments), và quản lý Quỹ thu chi thủ công (Cash Transactions & Expense Categories).

---

## 1. Các file đã tạo / chỉnh sửa

### Tầng Xác thực dữ liệu (Validations)
- `src/validations/ingredientValidation.js` [NEW]: Định cấu hình Joi schema cho tạo/sửa thông tin nguyên liệu.
- `src/validations/stockValidation.js` [NEW]: Định cấu hình Joi schema cho nhập kho (`StockImport`) và điều chỉnh kho (`StockAdjustment`).
- `src/validations/cashValidation.js` [NEW]: Định cấu hình Joi schema cho giao dịch thu chi thủ công (`CashTransaction` MANUAL) và danh mục chi phí.

### Tầng Dịch vụ nghiệp vụ (Services)
- `src/services/ingredientService.js` [NEW]: Logic quản lý nguyên liệu, kiểm tra ràng buộc không cho soft-delete nguyên liệu nếu đang nằm trong công thức của sản phẩm đang dùng.
- `src/services/stockService.js` [NEW]: Logic thực hiện nhập kho (cộng dồn tồn kho) và điều chỉnh kho thủ công (chặn tồn kho âm, bắt buộc nhập lý do chi tiết) chạy trong transaction.
- `src/services/cashService.js` [NEW]: Logic quản lý danh mục chi, tạo phiếu thu chi thủ công ngoài đơn hàng và kết xuất báo cáo dòng tiền tổng hợp theo ngày/tháng/phương thức/danh mục chi.

### Tầng Điều hướng (Controllers & Routes)
- `src/controllers/ingredientController.js` & `src/routes/ingredientRoutes.js` [NEW]: API cho nguyên liệu.
- `src/controllers/stockController.js` & `src/routes/stockRoutes.js` [NEW]: API cho nhập kho và điều chỉnh tồn kho.
- `src/controllers/cashController.js` & `src/routes/cashRoutes.js` [NEW]: API cho quỹ thu chi và danh mục chi phí.
- `src/routes/index.js` [MODIFY]: Đăng ký toàn bộ các endpoint mới vào hệ thống định tuyến `/api/v1`.

### Tầng Kiểm thử (Tests)
- `tests/ingredientService.test.js` [NEW]: Kiểm tra các hành vi của nguyên liệu.
- `tests/stockService.test.js` [NEW]: Kiểm tra nghiệp vụ kho.
- `tests/cashService.test.js` [NEW]: Kiểm tra nghiệp vụ tài chính và báo cáo summary.

---

## 2. Quy tắc nghiệp vụ cốt lõi đã áp dụng

### A. Quản lý Nguyên liệu & Kho hàng
1. **Chặn xóa nguyên liệu đang dùng**: Khi yêu cầu xóa, hệ thống đếm số bản ghi công thức trong `ProductIngredient`. Nếu lớn hơn 0, chặn xóa và trả về lỗi `400`.
2. **Nhập kho**: Chỉ thực hiện tăng `currentStock` và ghi nhận nhật ký nhập kho. Giá vốn `costPerUnit` của nguyên liệu trong bảng `Ingredient` không tự động thay đổi trung bình (được quản trị viên cập nhật thủ công nếu cần thiết).
3. **Điều chỉnh kho dã chiến**:
   - Cho phép `delta` âm hoặc dương để biểu thị hao hụt hoặc kiểm thừa.
   - Lý do (`reason`) là thuộc tính bắt buộc, tối thiểu 10 ký tự để giải trình rõ ràng.
   - Chặn không cho tồn kho sau điều chỉnh bị âm (`currentStock + delta < 0`).

### B. Quản lý Quỹ tài chính & Báo cáo
1. **Giao dịch thủ công ngoài đơn**:
   - `type` phải là `INCOME` hoặc `EXPENSE`.
   - `referenceType` luôn mặc định là `MANUAL` và `orderId` là `null`.
   - `expenseCategoryId` là bắt buộc đối với giao dịch `EXPENSE` (chi phí) và bắt buộc phải bằng `null` đối với giao dịch `INCOME` (thu nhập).
2. **Báo cáo tổng hợp quỹ (`GET /cash-transactions/summary`)**:
   - Tính toán doanh thu ròng: `netProfit = totalIncome - totalExpense`.
   - Phân nhóm số tiền thu/chi theo từng phương thức thanh toán (`CASH`, `BANKING`, `MOMO`, `VNPAY`).
   - Phân nhóm chi phí theo danh mục chi tiêu thực tế để admin kiểm soát ngân sách.

---

## 3. Kết quả kiểm tra & Kiểm thử (Verification)

- Toàn bộ **53 unit test cases** thuộc **10 file kiểm thử** đã **PASS 100%** thông qua Vitest.
- Hệ thống phân quyền được cấu hình chặt chẽ:
  - Xem danh mục chi phí/nguyên liệu/nhập kho/điều chỉnh kho: ADMIN, STAFF.
  - Tạo mới/cập nhật nguyên liệu, điều chỉnh tồn kho, quản lý danh mục chi phí và quỹ thu chi thủ công: Chỉ ADMIN.

---

## 4. Kế hoạch cho Phase tiếp theo (Phase 6)

Phase tiếp theo sẽ hoàn thiện giao diện báo cáo Dashboard và luồng sự kiện realtime:
1. **API Overview**: Tổng quan doanh thu, số đơn, lượt khách hôm nay.
2. **Thống kê chi tiết**: Doanh thu theo ngày/tuần/tháng, sản phẩm bán chạy nhất.
3. **Socket.IO Realtime**: Đẩy cảnh báo tồn kho thấp (`stock:lowAlert`) tới quản trị viên khi khấu trừ kho làm tồn kho xuống dưới hạn mức.
