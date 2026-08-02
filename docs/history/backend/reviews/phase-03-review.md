# Phase 3 Review - Products & Categories (Sản phẩm & Danh mục)

> **Status:** Historical
> **Primary ownership:** Backend
> **Cross-stack impact:** Yes
> **Current reference:** [Current documentation](../../../README.md)
> Metrics, limits, and conclusions below are historical snapshots. Current documentation takes precedence.

Đánh giá quá trình triển khai cấu phần quản lý Danh mục sản phẩm (Categories) và Sản phẩm (Products), kết hợp upload hình ảnh lên Supabase Storage.

---

## 1. Các file đã tạo / chỉnh sửa

### Tầng Trung gian (Middlewares)
- `src/middlewares/uploadMiddleware.js`:
  - Cấu hình Multer để lưu tệp tin tạm thời vào thư mục local `/uploads`.
  - Tích hợp `@supabase/supabase-js` để tải tệp tin lên Supabase Storage Bucket (`pos-images`).
  - Hàm helper `deleteFromSupabase()` để tự động dọn dẹp và xóa tệp tin ảnh trên đám mây khi có cập nhật hoặc xóa sản phẩm.

### Nghiệp vụ & Dữ liệu (Services)
- `src/services/categoryService.js`:
  - Lấy danh sách danh mục (bỏ qua các danh mục đã bị xóa mềm).
  - Tạo, cập nhật danh mục.
  - Xóa mềm danh mục (`deleteCategory()`): Kiểm tra ràng buộc đặc biệt — chỉ cho phép xóa nếu danh mục không chứa bất kỳ sản phẩm nào đang hoạt động (`status != DISCONTINUED` và chưa bị xóa mềm).
- `src/services/productService.js`:
  - Danh sách sản phẩm: Phân trang linh hoạt, lọc theo khoảng giá (`minPrice`, `maxPrice`), danh mục (`categoryId`), trạng thái sản phẩm, và tìm kiếm tương đối không phân biệt hoa thường theo từ khóa.
  - Chi tiết sản phẩm.
  - Tạo sản phẩm (`createProduct()`): Xác thực danh mục gán kèm phải tồn tại và hoạt động.
  - Cập nhật sản phẩm (`updateProduct()`): Nếu có tệp tin ảnh mới được truyền lên, hệ thống tự động tải lên và dọn dẹp tệp tin ảnh cũ trên Supabase Storage. Trường hợp cập nhật thất bại, ảnh vừa up lên sẽ tự động được xóa để tránh rác storage.
  - Xóa mềm sản phẩm (`deleteProduct()`): Chuyển trạng thái sản phẩm sang `DISCONTINUED` và đặt `deletedAt`.

### Controllers & Routes & Validation
- `src/controllers/categoryController.js`, `src/controllers/productController.js`
- `src/routes/categoryRoutes.js`, `src/routes/productRoutes.js`
- `src/validations/categoryValidation.js`, `src/validations/productValidation.js` (Sử dụng Joi để kiểm tra tính toàn vẹn dữ liệu đầu vào).

---

## 2. Kết quả kiểm tra & Kiểm thử (Verification)
- Đã chạy kịch bản kiểm thử thủ công qua file [test-products.js](../../../../pos-backend/scratch/test-products.js) để kiểm tra:
  - Tạo danh mục đồ uống và thức ăn thành công.
  - Tạo sản phẩm mới kèm upload ảnh thực tế lên Supabase Bucket hoạt động trơn tru, lấy được URL ảnh công khai.
  - Lọc sản phẩm theo khoảng giá và phân trang trả về đúng kết quả.
  - Xóa mềm danh mục hoạt động đúng thiết kế (chặn xóa nếu danh mục còn sản phẩm, cho phép xóa nếu danh mục trống).
  - Cập nhật ảnh sản phẩm mới thành công và xóa tệp tin cũ khỏi Supabase Bucket thành công.
