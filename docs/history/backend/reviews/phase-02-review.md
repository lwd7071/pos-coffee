# Phase 2 Review - Auth & Users (Xác thực & Người dùng)

> **Status:** Historical
> **Primary ownership:** Backend
> **Cross-stack impact:** Yes
> **Current reference:** [Current documentation](../../../README.md)
> Metrics, limits, and conclusions below are historical snapshots. Current documentation takes precedence.

Đánh giá quá trình triển khai cấu phần Xác thực (Authentication) và Quản lý Người dùng/Vai trò (Users & Roles).

---

## 1. Các file đã tạo / chỉnh sửa

### Cơ sở dữ liệu & Cấu hình
- `src/config/seed.js`: Tạo dữ liệu mẫu cho 3 vai trò hệ thống: `ADMIN`, `STAFF`, `USER` khi ứng dụng khởi động.

### Middlewares
- `src/middlewares/authMiddleware.js`:
  - Trích xuất token Bearer từ header `Authorization`.
  - Giải mã và xác thực chữ ký JWT để lấy thông tin người dùng (`req.user`).
- `src/middlewares/roleMiddleware.js`:
  - Middleware phân quyền truy cập dựa trên danh sách các vai trò được phép (ví dụ: `authorize('ADMIN', 'STAFF')`).
- `src/middlewares/validateMiddleware.js`:
  - Middleware trung gian thực hiện xác thực cấu trúc request data (body, query, params) bằng Joi.

### Nghiệp vụ & Dữ liệu (Services)
- `src/services/authService.js`:
  - `register()`: Đăng ký tài khoản (tự động phân vai trò ADMIN nếu là người dùng đầu tiên của hệ thống).
  - `login()`: Đối chiếu mật khẩu bằng bcrypt, ký JWT token và trả về thông tin.
  - `getMe()`: Truy xuất dữ liệu cá nhân của user đang đăng nhập.
  - `logout()`: Xử lý đăng xuất (phía client tự dọn dẹp token).
- `src/services/userService.js`:
  - API CRUD quản lý khách hàng & nhân viên, phân trang kết quả, tìm kiếm theo tên/email, lọc theo trạng thái hoạt động.
  - Hỗ trợ soft-delete thông qua trường `deletedAt`.
  - `assignRoles()`: Gán danh sách vai trò cho một tài khoản cụ thể.
- `src/services/roleService.js`:
  - API CRUD danh sách các vai trò trong hệ thống.

### Controllers & Routes
- `src/controllers/authController.js`, `src/controllers/userController.js`, `src/controllers/roleController.js`
- `src/routes/authRoutes.js`, `src/routes/userRoutes.js`, `src/routes/roleRoutes.js`
- `src/routes/index.js` (tập hợp tất cả các routes).

---

## 2. Kết quả kiểm tra & Kiểm thử (Verification)
- Đã chạy kịch bản thử nghiệm thủ công qua file thử nghiệm [test-auth.js](../../../../pos-backend/scratch/test-auth.js) kết nối trực tiếp đến PostgreSQL (Supabase) để kiểm tra:
  - Tạo tài khoản ADMIN đầu tiên thành công.
  - Đăng ký tài khoản STAFF và USER thứ hai thành công.
  - Đăng nhập lấy token, gọi API lấy thông tin cá nhân `/me` hoạt động bình thường.
  - Gán vai trò cho user, kiểm thử phân quyền Route hoạt động đúng đắn (nếu dùng token USER gọi API ADMIN sẽ bị chặn bằng mã lỗi `403 Forbidden`).
