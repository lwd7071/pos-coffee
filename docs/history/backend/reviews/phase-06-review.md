# Phase 6 Review: Dashboard & Realtime

> **Status:** Historical
> **Primary ownership:** Backend
> **Cross-stack impact:** Yes
> **Current reference:** [Current documentation](../../../README.md)
> Metrics, limits, and conclusions below are historical snapshots. Current documentation takes precedence.

> **Superseded payment implementation:** Webhook MoMo, `completeMoMoPayment` và `paymentService.js` được nhắc bên dưới là artifact lịch sử đã bị loại khỏi runtime. Realtime hiện hành là authenticated Socket.IO server-push; xem [Business rules](../../../common/business-rules.md#9-realtime).

## 1. Tổng quan nội dung đã hoàn thành
Phase 6 tập trung vào việc xây dựng hệ thống báo cáo, thống kê và cập nhật realtime cho backend POS. Các tính năng chính đã được hoàn thiện:

- **Dashboard APIs**:
  - `GET /api/v1/dashboard/overview`: Cung cấp thông tin tổng quan trong ngày (doanh thu, chi phí, lợi nhuận, số đơn hàng theo trạng thái, số bàn đang có khách, số lượng nguyên liệu sắp hết).
  - `GET /api/v1/dashboard/revenue`: Báo cáo doanh thu/chi phí theo các chu kỳ `daily`, `weekly`, `monthly`. Có hỗ trợ format múi giờ chuẩn UTC+7.
  - `GET /api/v1/dashboard/top-products`: Danh sách top sản phẩm bán chạy dựa trên số lượng từ các đơn hàng đã `COMPLETED`.
  - `GET /api/v1/dashboard/order-stats`: Thống kê tổng hợp số lượng và giá trị trung bình đơn hàng theo trạng thái.

- **Realtime (Socket.IO)**:
  - Cấu hình file `src/socket/index.js` và bind vào Express HTTP server.
  - Tích hợp sự kiện `table:statusUpdated`: tự động emit mỗi khi bàn ăn được chuyển trạng thái (AVAILABLE <-> OCCUPIED).
  - Tích hợp sự kiện `stock:lowAlert`: tự động emit danh sách nguyên liệu dưới định mức tồn kho an toàn sau mỗi lần trừ kho (`checkAndEmitStockAlerts`).

## 2. Các bugs phát hiện và xử lý sau khi Diagnose (Code Review)

Quá trình diagnose mã nguồn đã phát hiện 3 bugs tiềm ẩn, tất cả đều đã được khắc phục ngay lập tức:

### Bug 1: Ghi nhận sai lịch sử trạng thái trong Webhook MoMo
- **Mô tả & Nguyên nhân**: Khi MoMo gọi IPN (Webhook) thông báo thanh toán thành công, hàm `completeMoMoPayment` trong `paymentService.js` tạo bản ghi lịch sử trạng thái (`orderStatusHistory`) nhưng hardcode giá trị `oldStatus: 'PENDING'`. Nếu nhân viên đã chuyển đơn hàng sang `PROCESSING` trước khi IPN đến, lịch sử sẽ bị ghi sai lệch (từ PENDING -> COMPLETED thay vì PROCESSING -> COMPLETED).
- **Cách fix**: Sửa `oldStatus: 'PENDING'` thành `oldStatus: order.status` (sử dụng trạng thái hiện tại của đơn hàng lấy từ DB) ở bước ghi lịch sử trạng thái.

### Bug 2: Thiếu giới hạn an toàn cho tham số query trong API
- **Mô tả & Nguyên nhân**: Trong file `dashboardValidation.js`, schema validate `limit` cho API `getTopProducts` chỉ kiểm tra giá trị tối thiểu `.min(1)` nhưng lại quên đặt giới hạn tối đa. Kẻ tấn công hoặc lỗi client có thể truyền `limit=1000000` dẫn đến truy vấn SQL quá lớn, gây quá tải (Denial of Service).
- **Cách fix**: Đã thêm constraint `.max(50)` cho tham số `limit` trong schema, đảm bảo API luôn trả về tối đa 50 sản phẩm.

### Bug 3: Nhầm lẫn comment ngữ nghĩa xử lý Exception
- **Mô tả & Nguyên nhân**: Ở các block `try...catch` bao quanh các đoạn mã `io.emit` trong `orderService.js`, `paymentService.js`, `tableService.js`, comment cũ bị copy-paste sai ghi là `"Ignored for testing"`. Comment này gây hiểu lầm rằng khối lệnh catch sinh ra chỉ phục vụ việc chạy test mà bỏ qua lỗi thực tế trên production.
- **Cách fix**: Đã chỉnh sửa thành comment chính xác: `"Socket errors must not crash or rollback the core business transaction"`. Ý nghĩa đúng là: Các lỗi phát sinh trong quá trình đẩy Socket events (ví dụ mất kết nối redis pub/sub, lỗi socket io) không được phép làm gián đoạn (crash) hoặc rollback nghiệp vụ lõi (đã lưu DB thành công).

## 3. Kết quả kiểm thử
- Đã chạy suite test tự động (bằng Vitest).
- **Kết quả**: Tất cả **64/64 test cases** (bao gồm integration test cho dashboard, socket và thanh toán) đều PASS. Dự án đã sẵn sàng cho Phase 7 (Hoàn thiện và Deploy).
