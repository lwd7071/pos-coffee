# POS System - Project Context & Domain Language

Tài liệu này ghi nhận toàn bộ Stack công nghệ, Design Patterns, Tiến độ các Phase, các Quy tắc nghiệp vụ và Thuật ngữ miền (Domain Language) đã thống nhất trong dự án **POS & Store Management**.

---

## 1. Stack công nghệ & Thư viện sử dụng
* **Runtime**: Node.js (phiên bản 18+)
* **Framework**: Express.js (ES Modules, `"type": "module"`)
* **ORM**: Prisma Client (v5.x / v6.x) kết nối với PostgreSQL
* **Database**: PostgreSQL (đám mây Supabase Cloud)
* **Xác thực & Phân quyền**: JWT (sử dụng thư viện `bcrypt` mã hóa mật khẩu và `jsonwebtoken` quản lý access/refresh token)
* **Quản lý tệp tin**: Multer (xử lý multipart/form-data) kết hợp với Supabase Storage để lưu trữ hình ảnh sản phẩm.
* **Thời gian thực (Realtime)**: Socket.IO tích hợp song song với Express server.
* **Xác thực dữ liệu**: Joi validation middleware.
* **Kiểm thử tự động**: Vitest.

---

## 2. Design Patterns & Code Standards

Dự án tuân thủ nghiêm ngặt mô hình 3 lớp: **Route -> Controller -> Service -> Database**.

### Tầng Routes (Route & Middleware)
* Chịu trách nhiệm định tuyến, validate cấu trúc request (body, query, params) bằng Joi validation middleware.
* Bảo vệ API (`authMiddleware`) và phân quyền người dùng (`roleMiddleware`) trước khi chuyển tiếp sang Controller.
* *Ví dụ*: `router.post('/products', authMiddleware, roleMiddleware(['ADMIN']), validateBody(productSchema), productController.createProduct);`

### Tầng Controllers (Controller & Response Format)
* Nhận request từ Express, bóc tách tham số, chuyển giao dữ liệu cho tầng Service.
* Bắt buộc bọc trong block `try/catch` để bắt lỗi bất đồng bộ và chuyển tiếp lỗi tới global error handler (`next(error)`).
* Trả về dữ liệu cho Client bằng format chuẩn thông qua các hàm helper trong `src/utils/response.js`:
  * `successResponse(res, data, message, statusCode)`
  * `errorResponse(res, message, statusCode)`
  * `paginatedResponse(res, data, pagination, message)`

### Tầng Services (Business Logic & Database)
* Nơi thực thi 100% logic nghiệp vụ của hệ thống và tương tác với cơ sở dữ liệu qua Prisma Client.
* **Cơ chế báo lỗi nghiệp vụ**: Khi dữ liệu không hợp lệ hoặc xảy ra lỗi logic (ví dụ: danh mục không tồn tại, tài khoản đã đăng ký...), tầng Service **bắt buộc throw đối tượng lỗi có cấu trúc `{ status, message }`**. 
  * *Ví dụ*: `throw { status: 404, message: 'Sản phẩm không tồn tại.' };`
  * Global error handler (`errorMiddleware.js`) sẽ tự động bắt đối tượng này và phản hồi dạng `errorResponse` về client với HTTP status tương ứng.
* Đối với các tác vụ ghi dữ liệu liên quan đến nhiều bảng cùng lúc (ví dụ: tạo đơn hàng vừa ghi Order, OrderItem, vừa trừ kho và cập nhật bàn), bắt buộc sử dụng **Prisma Transaction** (`prisma.$transaction`) để bảo toàn tính toàn vẹn dữ liệu.

---

## 3. Tiến độ dự án (Phase Status)

* **✅ Phase 0 — Setup Database (Hoàn thành)**: Thiết kế và khởi tạo thành công cấu trúc CSDL gồm 19 bảng với đầy đủ khóa ngoại, quan hệ thực thể, soft-delete. Đã tạo schema SQL cho MySQL và PostgreSQL/Supabase.
* **✅ Phase 1 — Foundation (Hoàn thành)**: Cấu hình Express, Prisma Client, tích hợp Socket.IO, cấu hình lưu trữ Supabase Storage, định nghĩa hệ thống mã lỗi, hàm format response và global error handler.
* **✅ Phase 2 — Auth & Users (Hoàn thành)**: Triển khai seed dữ liệu vai trò (ADMIN, STAFF, USER), tạo API đăng ký, đăng nhập (trả JWT), đăng xuất, lấy thông tin cá nhân, quản lý tài khoản người dùng và phân quyền.
* **✅ Phase 3 — Products & Categories (Hoàn thành)**: API CRUD cho Danh mục (Categories) và Sản phẩm (Products), tích hợp upload ảnh sản phẩm lên Supabase Storage và tự động dọn dẹp ảnh cũ khi cập nhật.
* **✅ Phase 4 — Orders & Payments (Hoàn thành)**: Tích hợp cổng thanh toán MoMo (AIO Online, QuickPay tại quầy, Webhook IPN signature validation, idempotency chống trùng lặp). Triển khai toàn bộ APIs & logic nghiệp vụ cho Bàn ăn (`Table`), Mã giảm giá (`Coupon`), Địa chỉ khách hàng (`Address`), và Đơn hàng (`Order`). Toàn bộ luồng tạo đơn và cập nhật trạng thái được bảo đảm tính toàn vẹn bằng Prisma Transaction, tích hợp tự động khấu trừ tồn kho nguyên liệu khi hoàn thành đơn, tự động xoay vòng trạng thái bàn ăn, và lock row coupon để tránh race condition.
* **✅ Phase 5 — Inventory & Finance (Hoàn thành)**: Quản lý nguyên liệu (`Ingredients`), nhập kho (`Stock Import`), điều chỉnh kho (`Stock Adjustment`), danh mục chi phí (`Expense Categories`), giao dịch thu chi thủ công (`Cash Transactions`), và báo cáo tổng hợp quỹ tiền mặt/chuyển khoản/ví điện tử cho admin. Thiết lập chặt chẽ các ràng buộc soft-delete nguyên liệu, kiểm soát số lượng tồn kho (không cho phép tồn kho âm), và bắt buộc lý do điều chỉnh giải trình rõ ràng.
* **✅ Phase 6 — Dashboard & Realtime (Hoàn thành)**: Triển khai 4 API báo cáo cho admin: tổng quan hôm nay (`getTodayOverview` — doanh thu/chi phí/lợi nhuận trong ngày, số bàn đang OCCUPIED, số nguyên liệu dưới định mức), thống kê doanh thu theo kỳ (`getRevenueStats` — hỗ trợ `daily`/`weekly`/`monthly`, quy đổi múi giờ ICT qua helper `getUTCRangeFromICTDates`), top sản phẩm bán chạy (`getTopProducts` — join `order_items` với `orders` đã `COMPLETED`, giới hạn tối đa 50), và thống kê đơn hàng theo trạng thái (`getOrderStats`). Tích hợp hoàn chỉnh 4 Socket.IO events: `order:new`, `order:statusUpdated` (đã có từ Phase 4), `table:statusUpdated` (phát từ `tableService`, `orderService`, `paymentService` khi bàn ăn thay đổi trạng thái), `stock:lowAlert` (phát từ `checkAndEmitStockAlerts` sau mỗi lần khấu trừ kho). Sau diagnose, phát hiện và fix 3 bugs: (1) `paymentService.js` — `oldStatus` hardcode `'PENDING'` thay vì `order.status` thực tế, (2) `dashboardValidation.js` — `limit` thiếu `.max(50)`, (3) comment sai ngữ nghĩa `"Ignored for testing"` ở catch block xung quanh `socket.emit` trong `orderService`, `paymentService`, `tableService` — đã sửa thành `"Socket errors must not crash or rollback the core business transaction"`. Toàn bộ 64 test cases pass với Vitest.

---

## 4. Quyết định nghiệp vụ đã thống nhất (Business Rules)

### Bàn ăn (Table)
* Trạng thái bàn ăn gồm: `AVAILABLE` (sẵn sàng) và `OCCUPIED` (đang có khách).
* Khi đơn hàng ăn tại quán (`IN_STORE`) được tạo ở trạng thái `PENDING`, bàn ăn gán kèm đơn sẽ **tự động chuyển sang `OCCUPIED`**.
* Khi đơn hàng hoàn thành (`COMPLETED`) hoặc bị hủy (`CANCELLED`), bàn ăn đó sẽ **tự động giải phóng về lại `AVAILABLE`**.
* Không cho phép xóa bàn ăn nếu bàn đó đang ở trạng thái `OCCUPIED`.

### Mã giảm giá (Coupon)
* Xác thực hợp lệ: Mã giảm giá phải đang hoạt động (`active: true`), nằm trong khoảng thời gian hiệu lực (`startDate` <= Hiện tại <= `endDate`), và giá trị đơn hàng tạm tính phải `>= minOrderValue`.
* Giới hạn sử dụng toàn hệ thống: Nếu `usageLimit > 0` thì tổng số lượt đã dùng phải nhỏ hơn giới hạn (`usedCount < usageLimit`). Giá trị `0` biểu thị không giới hạn lượt dùng hệ thống.
* Giới hạn cá nhân: **Mỗi khách hàng (`customerId`) chỉ được sử dụng một mã giảm giá tối đa 1 lần duy nhất** (kiểm tra chéo thông qua bảng `coupon_usages` trước khi áp dụng).
* Cách tính giảm giá: Giảm giá phần trăm (`PERCENTAGE`) bắt buộc phải áp trần giảm giá tối đa (`maxDiscount`) nếu trường này được định cấu hình.

### Khấu trừ tồn kho nguyên liệu (Stock Deduction)
* Tồn kho nguyên liệu thực tế chỉ bị trừ khi trạng thái đơn hàng đổi sang **`COMPLETED`** (thanh toán thành công).
* Đơn hàng đã `COMPLETED` **không cho phép hủy (`CANCELLED`)**.
* Đơn hàng đang ở các trạng thái trước đó (`PENDING`, `PROCESSING`) khi hủy sẽ không cần hoàn lại kho nguyên liệu (vì lúc đó kho chưa bị trừ thực tế).

### Dòng tiền & Giao dịch thủ công (CashTransaction)
* Giao dịch dòng tiền thu nhập (`INCOME`) liên kết với đơn hàng sẽ được tự động tạo tại thời điểm đơn hàng chuyển sang `COMPLETED`.
* Với đơn tiền mặt tại quầy (`IN_STORE` + `CASH`): đơn hoàn tất ngay khi tạo và dòng tiền được ghi nhận lập tức.
* Với đơn online giao tận nơi (`CASH` / COD) hoặc chuyển khoản (`BANKING`): Nhân viên sẽ đối soát thủ công bên ngoài, sau đó cập nhật đơn hàng thành `COMPLETED` qua API cập nhật trạng thái đơn. Hành động này sẽ tự động kích hoạt tạo `CashTransaction` (INCOME) tương ứng.

### Địa chỉ giao hàng (Address)
* Một người dùng có thể lưu nhiều địa chỉ nhận hàng.
* Khi thêm mới hoặc cập nhật một địa chỉ là địa chỉ mặc định (`isDefault: true`), tất cả các địa chỉ khác của người dùng đó sẽ tự động chuyển về `isDefault: false` trong cùng một transaction.

---

## 5. Thuật ngữ miền (Domain Language)

* **Order** (Đơn hàng): Yêu cầu mua sản phẩm của khách hàng, phân loại thành `ONLINE` (giao hàng/tự đến lấy) hoặc `IN_STORE` (phục vụ tại quầy). *Tránh dùng*: Cart, Bill.
* **Payment** (Phiên thanh toán): Bản ghi đại diện cho một yêu cầu thanh toán được liên kết 1-1 với đơn hàng, theo dõi trạng thái thanh toán tổng thể (PENDING/COMPLETED/FAILED) và phương thức thanh toán đã chọn (CASH/MOMO/BANKING). Một Order luôn có đúng một Payment được tạo tự động khi tạo đơn. *Tránh dùng*: Transaction, Bill Payment.
* **PaymentTransaction** (Log giao dịch cổng thanh toán): Bản ghi chi tiết các request/response/webhook nhận từ cổng thanh toán bên thứ ba (MoMo, VNPay) để đối soát, audit và chống trùng lặp (idempotency). Một Payment có thể có nhiều PaymentTransaction khi retry hoặc webhook gửi lại. Chỉ dùng cho thanh toán online qua cổng bên thứ ba, không dùng cho CASH. *Tránh dùng*: Payment History, Payment Log.
* **AIO Payment** (Thanh toán online MoMo): Giao dịch thanh toán online thông qua việc chuyển hướng khách hàng sang cổng All-In-One của MoMo để quét mã hoặc nhập thẻ. *Tránh dùng*: Web Payment, Redirect Payment.
* **QuickPay** (Thanh toán tại quầy qua mã khách hàng): Phương thức thanh toán tại quầy khi thu ngân dùng máy quét để quét mã vạch/QR động hiển thị trên ứng dụng MoMo của khách hàng. *Tránh dùng*: POS Scan, Barcode Payment.
* **Coupon** (Mã giảm giá): Chuỗi ký tự khuyến mãi áp dụng vào đơn hàng nhằm giảm một số tiền cố định hoặc một tỷ lệ phần trăm từ tổng tiền tạm tính. *Tránh dùng*: Discount code, Voucher.
* **Table** (Bàn ăn): Bàn vật lý tại cửa hàng gán cho đơn hàng ăn tại quầy, có trạng thái tự động xoay vòng giữa trống và có khách. *Tránh dùng*: Desk, Seat.
* **CashTransaction** (Giao dịch thu chi): Nhật ký tài chính lưu trữ các khoản thu (`INCOME`) hoặc chi (`EXPENSE`) thực tế tại cửa hàng, liên kết với đơn hàng hoặc các hoạt động vận hành khác. *Tránh dùng*: Ledger, Money movement.

---

## 6. Chiến lược Xóa dữ liệu (Deletion Strategy)

Dự án sử dụng **2 chiến lược xóa khác nhau** tùy vào tính chất của dữ liệu và yêu cầu audit trail.

### Soft Delete (Xóa mềm - Đánh dấu deletedAt)

**Áp dụng cho:** User, Category, Product, Ingredient

**Đặc điểm:**
- Không xóa vật lý record khỏi database
- Đánh dấu trường `deletedAt` bằng timestamp hiện tại
- Tất cả query phải thêm điều kiện `WHERE deletedAt IS NULL` để lọc ra các record đang hoạt động

**Lý do sử dụng:**
1. **Bảo toàn tham chiếu lịch sử**: OrderItem tham chiếu đến Product, nếu xóa vật lý Product thì không thể tra cứu đơn hàng cũ.
2. **Audit trail & Compliance**: Cần giữ lại lịch sử người dùng, sản phẩm đã bán để đối soát tài chính, thuế, và tuân thủ pháp luật.
3. **Khả năng phục hồi**: Có thể restore (đặt lại `deletedAt = null`) nếu xóa nhầm.
4. **Báo cáo lịch sử**: Dashboard cần hiển thị doanh thu theo sản phẩm đã ngừng kinh doanh trong quá khứ.

**Ràng buộc implementation:**
- Service layer: Tất cả `findMany()` phải có `WHERE: { deletedAt: null }`
- Soft delete operation: `UPDATE table SET deletedAt = NOW(), status = 'DISCONTINUED' WHERE id = ?`

### Hard Delete (Xóa vật lý)

**Áp dụng cho:** Table, Coupon, Address, Role, ExpenseCategory

**Đặc điểm:**
- Xóa vật lý record khỏi database bằng SQL `DELETE`
- Không thể phục hồi sau khi xóa

**Lý do sử dụng:**
1. **Master data đơn giản**: Table, ExpenseCategory là dữ liệu cấu hình không ảnh hưởng lâu dài đến nghiệp vụ.
2. **Order đã lưu snapshot**: 
   - Order lưu `discountAmount` tính sẵn, không cần giữ Coupon gốc.
   - Order lưu `tableId` nhưng chỉ là tham chiếu yếu, không cần giữ Table sau khi đơn hoàn thành.
   - Order lưu thông tin địa chỉ (có thể mở rộng lưu snapshot text), không bắt buộc giữ Address record.
3. **Dữ liệu thay đổi liên tục**: Address của khách hàng có thể đổi mỗi tuần, không cần giữ toàn bộ lịch sử.

**Ràng buộc implementation:**
- Kiểm tra foreign key constraint trước khi xóa:
  - Table: Không xóa nếu `status = 'OCCUPIED'` hoặc còn Order `PENDING/PROCESSING` tham chiếu.
  - Coupon: Không xóa nếu còn Order `PENDING/PROCESSING` đang sử dụng.
  - Address: Không xóa địa chỉ mặc định nếu user còn địa chỉ khác (yêu cầu đặt mặc định cho địa chỉ khác trước).
- Delete operation: `prisma.table.delete({ where: { id } })`

---

## 7. Quy ước Xử lý lỗi (Error Handling Conventions)

### Format lỗi nghiệp vụ từ Service Layer

Services **bắt buộc** throw object với cấu trúc:
```javascript
throw { status: <HTTP_STATUS_CODE>, message: '<Error message tiếng Việt>' };
```

Ví dụ:
```javascript
throw { status: 404, message: 'Sản phẩm không tồn tại.' };
throw { status: 400, message: 'Bàn "A1" hiện đang có khách.' };
throw { status: 409, message: 'Email đã được đăng ký.' };
```

Global error handler (`errorMiddleware.js`) sẽ tự động bắt và format thành response:
```json
{
  "success": false,
  "message": "Sản phẩm không tồn tại."
}
```

### HTTP Status Codes chuẩn

| Status Code | Khi nào dùng | Ví dụ |
|-------------|-------------|-------|
| **400 Bad Request** | Dữ liệu không hợp lệ, vi phạm business rules, validation failed | "Giá trị đơn hàng tối thiểu phải >= 50,000đ", "Không thể xóa bàn đang có khách" |
| **401 Unauthorized** | Token không hợp lệ, hết hạn, hoặc không có token | "Token không hợp lệ hoặc đã hết hạn" |
| **403 Forbidden** | User đã đăng nhập nhưng không đủ quyền truy cập resource (role không đủ) | "Bạn không có quyền truy cập chức năng này" |
| **404 Not Found** | Resource không tồn tại trong database | "Sản phẩm không tồn tại", "Đơn hàng không tìm thấy" |
| **409 Conflict** | Trùng lặp dữ liệu unique (email, tên danh mục, mã coupon, tên bàn) | "Email đã được đăng ký", "Mã giảm giá SALE50 đã tồn tại" |
| **500 Internal Server Error** | Lỗi server không mong đợi, database connection failed, exception không được handle | "Lỗi hệ thống khi tạo đơn hàng" |

### Convention về Error Messages

1. **Ngôn ngữ**: Luôn dùng **tiếng Việt có dấu** (nhất quán với success messages)
2. **Độ dài**: Ngắn gọn, rõ ràng, không quá 100 ký tự
3. **Hướng hành động**: Nói rõ vấn đề gì và người dùng cần làm gì (nếu có thể)
   - ✅ Tốt: "Mã giảm giá không tồn tại."
   - ❌ Không tốt: "Error: Invalid coupon code provided by user"
   - ✅ Tốt: "Không thể xóa danh mục này vì còn 5 sản phẩm đang hoạt động."
   - ❌ Không tốt: "Cannot delete category"
4. **Không expose technical details**: Không để lộ stack trace, table names, SQL queries ra client
5. **Specific hơn generic**: 
   - ✅ Tốt: "Bàn A1 hiện đang có khách."
   - ❌ Không tốt: "Invalid table status"

### Constants cho HTTP Status

File `src/utils/constants.js` đã định nghĩa:
```javascript
export const HTTP_STATUS = {
    OK: 200,
    CREATED: 201,
    BAD_REQUEST: 400,
    UNAUTHORIZED: 401,
    FORBIDDEN: 403,
    NOT_FOUND: 404,
    CONFLICT: 409,
    INTERNAL_SERVER_ERROR: 500,
};
```

Luôn sử dụng constants này thay vì hardcode number.

---

## 8. Lưu ý quan trọng cho các phase tiếp theo
1. **Validation & Errors**: Luôn viết schema Joi cho tất cả API đầu vào và kiểm tra nghiêm ngặt kiểu dữ liệu trước khi chuyển tiếp vào service. Tránh validate lỏng lẻo dẫn đến lỗi DB Prisma (ví dụ như ép kiểu số nguyên cho ID tự tăng).
2. **Xử lý bất đồng bộ**: Cần đảm bảo các sự kiện realtime bằng Socket.IO phát đi đúng thời điểm và chứa đúng payload (ví dụ: phát sự kiện `order:new` ngay sau khi tạo đơn hàng thành công trong transaction).
3. **Idempotency**: Đối với tất cả cổng thanh toán tích hợp sau này (như VNPay, Banking QR), bắt buộc học tập cấu trúc chống trùng lặp giao dịch của MoMo IPN (sử dụng bảng `payment_transactions` và kiểm tra `processedAt`).
