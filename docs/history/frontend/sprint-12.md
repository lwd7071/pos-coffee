# SPRINT 12 PLAN — KHẢO SÁT & XÂY DỰNG GIAO DIỆN KHÁCH HÀNG (CUSTOMER FRONTEND) [ĐANG TÁI NGHIỆM THU]

> **Status:** Historical
> **Primary ownership:** Frontend
> **Cross-stack impact:** Yes
> **Current reference:** [Current documentation](../../README.md)
> Metrics, limits, and conclusions below are historical snapshots. Current documentation takes precedence.

> **Current payment summary:** Checkout hiện render `CASH` cùng `BANKING/MOMO/VNPAY` khi có active QR PaymentAccount tương ứng. QR lấy từ PaymentAccount đã chọn và được xác nhận thủ công; các mô tả “VietQR”, active account chỉ CASH/BANKING và bảng “Cần sửa” bên dưới là snapshot lịch sử, không phải runtime contract hiện hành. Xem [Frontend architecture](../../frontend/architecture.md#customer-journey).

Tài liệu này ghi nhận implementation Sprint 12 đang có trong workspace. Từ 2026-07-23, trạng thái được hạ về **đang tái nghiệm thu** theo kế hoạch nâng cấp tuần tự; các tuyên bố hoàn tất trước đây chỉ được phục hồi sau khi gate tương ứng có log kiểm thử cô lập.

---

## 1. Kết quả Khảo sát Mã nguồn (Current Codebase Audit) & Đánh giá Rủi ro

### 1.1. Phân tích Xung đột Mã nguồn với Task Codex đang chạy song song

> [!IMPORTANT]
> **Xác nhận trạng thái phối hợp với Codex**:
> - File `pos-backend/src/routes/orderRoutes.js` và `pos-backend/src/services/orderIntake.js` hiện tại chưa bị thay đổi bởi Codex.
> - **Chiến lược phối hợp**: Trước khi thực hiện bất kỳ chỉnh sửa nào trên 2 file này, Flash sẽ kiểm tra diff thực tế. Nếu Codex đã hoàn thành việc sửa `GET /orders` cho `USER` và gán filter `customerId = req.user.id`, Flash sẽ **tái sử dụng 100% kết quả của Codex** để tránh gây xung đột (conflict/overwrite) mã nguồn.

---

### 1.2. Khảo sát API Backend & Kiểm toán Bảo mật (Security Audit)

| API Endpoint | Hiện trạng Backend | Đánh giá & Điều chỉnh Bảo mật / Logic |
| :--- | :--- | :--- |
| `POST /api/v1/auth/register` | **Đã có 100%** | Nhận `{ name, email, password, phone }`, tự động gán role `USER`. |
| `POST /api/v1/auth/login` | **Đã tái nghiệm thu Phase 7** | Trả `user`, `accessToken`; refresh session opaque nằm trong HttpOnly cookie, không nằm trong JSON. |
| `GET /api/v1/products`<br/>`GET /api/v1/categories` | **Cần mở Public & Bảo mật thông tin** | - Hiện tại cả 2 route đều bị chặn bởi `router.use(protect)`.<br/>- **Kiểm toán Bảo mật**: Khi mở Public `GET /products` và `GET /products/:id` cho khách vãng lai, **tuyệt đối KHÔNG ẩn chứa/rò rỉ `productIngredients` hay `costPerUnit`** (giá vốn nguyên liệu/công thức chế biến nội bộ). Chi tiết công thức `GET /products/:id/ingredients` vẫn được giữ nguyên middleware `authorize('ADMIN', 'STAFF')`. |
| `POST /api/v1/orders` | **Cần bổ sung pttt BANKING** | - Đã có `orderType: 'IN_STORE' \| 'ONLINE'`. Bắt buộc `addressId` cho `ONLINE`.<br/>- **Cập nhật**: Thêm `'BANKING'` vào `validPaymentMethods['ONLINE']` (`orderIntake.js`) để khách chọn chuyển khoản ngân hàng qua QR PaymentAccount. |
| `GET /api/v1/orders` | **Lỗi 403 (Phối hợp Codex fix)** | Bỏ `authorize('ADMIN', 'STAFF')` ở `GET /`, truyền `req.user` vào service để tự động lọc `where.customerId = currentUser.id` cho khách hàng `USER`. |
| `GET /api/v1/payment-accounts/active` | **Implemented** | Public API returns an active `CASH` or `BANKING` account; BANKING may include a static QR URL. |
| `GET / POST / PUT / DELETE /api/v1/addresses` | **Đã có 100%** | Bộ API CRUD địa chỉ nhận hàng cá nhân hoàn chỉnh. |

---

### 1.3. Khảo sát Cấu trúc Frontend & Lưu ý Giỏ hàng (Cart Architecture)

1. **Phân tách Khu vực Customer**:
   - Giữ nguyên toàn bộ 13 thư mục Admin/Staff hiện có.
   - Gom toàn bộ giao diện khách hàng vào thư mục riêng: **`src/pages/customer/`**.
2. **Quyết định Kỹ thuật về Giỏ hàng (`customerCartStore.js`)**:
   - Sử dụng Zustand store `src/stores/customerCartStore.js` kết hợp middleware `persist` lưu `localStorage` key `customer-cart-storage`.
   - > [!NOTE]
     > **Cảnh báo hạn chế (Documented Limitation)**: Giỏ hàng client-side lưu ở `localStorage` của từng trình duyệt/thiết bị cụ thể. Giỏ hàng **KHÔNG đồng bộ tự động giữa nhiều thiết bị khác nhau** của cùng 1 tài khoản user trước khi bấm Đặt hàng. Đây là thiết kế hợp lý, tối ưu tốc độ và không cần backend session cart. Dữ liệu chỉ đẩy lên Server khi bấm "Tiến hành Đặt hàng" (`POST /orders`).
3. **Layout riêng `CustomerLayout.jsx`**:
   - Navigation bar chuẩn E-commerce dành cho Khách hàng.
   - Điều hướng `IndexRedirect`: Người dùng role `USER` tự động được chuyển về `/menu`.

---

## 2. Kế hoạch Thay đổi Backend (Proposed Backend Changes)

### 2.1. Bảo mật API Sản phẩm (`productService.js` & `productRoutes.js`)
1. Bỏ `router.use(protect)` cho `GET /products` và `GET /products/:id` để khách vãng lai duyệt được menu.
2. Kiểm soát dữ liệu trả về của `getProductById` đối với khách hàng: Chỉ trả về thông tin public (`id`, `name`, `description`, `price`, `status`, `imageUrl`, `category`). **Loại bỏ `productIngredients` và `costPerUnit`** để bảo vệ công thức và giá vốn nội bộ của quán.

### 2.2. Xử lý Đơn hàng (`orderIntake.js` & `orderRoutes.js`)
1. Kiểm tra mã nguồn từ task Codex: Nếu Codex đã sửa `GET /orders` cho `USER`, giữ nguyên. Nếu chưa, bổ sung logic lọc `customerId` cho role `USER`.
2. Bổ sung `'BANKING'` vào `validPaymentMethods['ONLINE']`.

---

## 3. Kế hoạch Xây dựng Frontend (Proposed Frontend Changes)

### 3.1. Danh sách Components & Pages Mới

```text
pos-frontend/src/
├── api/
│   ├── customerOrderApi.js        # API layer cho khách hàng đặt hàng & xem đơn
│   └── customerAddressApi.js      # API layer quản lý địa chỉ
├── stores/
│   └── customerCartStore.js       # Zustand store giỏ hàng online (localStorage)
├── components/layout/
│   ├── CustomerLayout.jsx         # Layout riêng cho Customer (Navbar, Cart Drawer, Footer)
│   ├── CustomerHeader.jsx         # Header: Logo, Menu links, Search, Cart Icon, Profile Dropdown
│   └── CustomerFooter.jsx         # Footer thông tin cửa hàng, hotline
├── pages/customer/
│   ├── MenuList.jsx               # Trang xem Menu, filter danh mục, search, pagination
│   ├── ProductDetailModal.jsx     # Modal xem chi tiết món & ghi chú
│   ├── CartPage.jsx               # Trang/Drawer quản lý giỏ hàng & áp dụng Coupon
│   └── CheckoutPage.jsx           # Checkout: delivery/takeaway and CASH/BANKING/MOMO/VNPAY QR tĩnh
│   ├── OrderSuccessPage.jsx       # Trang xác nhận đặt hàng kèm mã QR VietQR
│   ├── MyOrdersPage.jsx           # Trang Lịch sử đơn hàng của tôi (Filter status tabs)
│   ├── MyOrderDetailPage.jsx      # Trang Chi tiết đơn hàng & timeline trạng thái
│   ├── MyAddressesPage.jsx        # Trang Quản lý sổ địa chỉ giao hàng
│   ├── CustomerLogin.jsx          # Trang Đăng nhập Khách hàng
│   └── CustomerRegister.jsx       # Trang Đăng ký Khách hàng
```

---

### 3.2. Authenticated Socket.IO Server-Push (đã tái nghiệm thu Phase 9)

- Frontend gửi access JWT trong `auth.token`; server xác thực account và join room `user:<id>` (ADMIN/STAFF join thêm `staff`).
- `order:statusUpdated` chỉ tới owner + staff bằng DTO `{ id, orderCode, status, customerId }`; USER khác không nhận.
- Trong `CustomerLayout.jsx`:
  - Lắng nghe event `order:statusUpdated`.
  - Nếu `updatedOrder.customerId === currentUser.id`:
    1. Hiển thị **Toast notification**: `"Đơn hàng #${updatedOrder.orderCode} của bạn đã chuyển sang trạng thái: ${STATUS_TEXT[updatedOrder.status]}"`.
    2. Tự động `queryClient.invalidateQueries(['customer-orders'])` để UI đơn hàng cập nhật trạng thái live không cần F5.

---

## 4. Kế hoạch Kiểm thử & Xác minh Chi tiết (Verification Plan)

### 4.1. Automated Unit/Integration Tests (Backend Vitest - File `pos-backend/tests/sprint12.customer.test.js`)

Thiết lập file test mới dành riêng cho luồng Customer với ít nhất 4 test case cụ thể:

1. **Test Case 1: Lấy danh sách sản phẩm công khai & Bảo mật thông tin (`GET /api/v1/products`)**:
   - Gọi `GET /api/v1/products` không truyền Authorization header.
   - **Xác minh**: Trả về `200 OK`. Dữ liệu danh sách sản phẩm hiển thị bình thường nhưng **KHÔNG rò rỉ `productIngredients` hay `costPerUnit`**.
2. **Test Case 2: Phân quyền & Cách ly dữ liệu Lịch sử đơn hàng (`GET /api/v1/orders`)**:
   - Tạo User A và User B. Đặt 1 đơn hàng cho User A và 1 đơn cho User B.
   - Login tài khoản User A, gọi `GET /api/v1/orders`.
   - **Xác minh**: Trả về `200 OK`. Danh sách đơn trả về **CHỈ chứa các đơn của User A** (`customerId === userA.id`), tuyệt đối không thấy đơn của User B.
3. **Test Case 3: Đặt đơn ONLINE thanh toán Chuyển khoản QR (`POST /api/v1/orders`)**:
   - Gọi POST /api/v1/orders với role USER, orderType ONLINE, fulfillmentType DELIVERY, paymentMethod BANKING và addressId hợp lệ thuộc USER.
   - **Xác minh**: Trả về `201 Created`. Bản ghi `Payment` đi kèm có `method === 'BANKING'` và `status === 'PENDING'`.
4. **Test Case 4: Quản lý Sổ địa chỉ Khách hàng (`/api/v1/addresses`)**:
   - Thực hiện chuỗi test `POST` (Tạo địa chỉ), `GET` (Lấy danh sách), `PUT` (Sửa thông tin), `DELETE` (Xóa địa chỉ).
   - **Xác minh**: Trả về status 200/201 chuẩn xác, địa chỉ mặc định đầu tiên tự động gán `isDefault = true`.

---

### 4.2. Manual Verification Checklist (Frontend Customer Flow)

1. **Kiểm thử Khách vãng lai**:
   - [ ] Truy cập `/menu` không cần login $\rightarrow$ Xem sản phẩm & danh mục bình thường.
   - [ ] Bấm "Thêm vào giỏ" / "Thanh toán" $\rightarrow$ Tự động yêu cầu đăng nhập hoặc chuyển về `/customer/login`.
2. **Kiểm thử Đăng ký / Đăng nhập Khách hàng**:
   - [ ] Đăng ký tài khoản mới $\rightarrow$ Đăng nhập thành công $\rightarrow$ Header hiển thị tên khách hàng & icon giỏ hàng.
3. **Kiểm thử Giỏ hàng & Mã giảm giá**:
   - [ ] Thêm món vào giỏ, nhập ghi chú món, thay đổi số lượng.
   - [ ] Nhập mã giảm giá $\rightarrow$ Giảm giá tính toán chính xác vào tổng tiền.
4. **Kiểm thử Thanh toán & Đặt hàng**:
   - [ ] Chọn phương thức `BANKING` $\rightarrow$ Đặt hàng thành công $\rightarrow$ Màn hình `/order-success` hiển thị Mã QR VietQR chuẩn.
5. **Kiểm thử authenticated Socket.IO server-push**:
   - [ ] Mở 2 trình duyệt: 1 bên Admin POS (`/orders`), 1 bên Customer (`/my-orders`).
   - [ ] Admin bấm đổi trạng thái đơn sang `PROCESSING` $\rightarrow$ Màn hình Customer nảy Toast và Badge trạng thái đổi live lập tức.


---

## Tái nghiệm thu 2026-07-23

Phase 0 đã thiết lập feedback loop và guard database test. Log RED/GREEN, gate và giới hạn xác minh nằm tại [PHASE0_REVALIDATION.md](../backend/phases/phase-00-revalidation.md). Các checklist runtime phía trên vẫn để mở cho đến phase tương ứng.

Phase 1 đã sửa và kiểm thử lại các lỗi runtime customer auth, guard, 401 và PaymentAccount. Bằng chứng RED/GREEN và gate nằm tại [PHASE1_CUSTOMER_RUNTIME.md](../backend/phases/phase-01-customer-runtime.md). Sprint 12 vẫn giữ trạng thái tái nghiệm thu cho đến khi hoàn thành các phase còn lại.

Phase 2 đã thêm fulfillment persisted (`DELIVERY`/`TAKEAWAY`), role/ownership rules, migration backfill và đồng bộ cart/checkout/success/history. Backend 21 files/76 tests và frontend 14 files/20 tests xanh; lint/build đạt. Migration/integration DB chưa chạy vì không có database test cô lập. Bằng chứng tại [PHASE2_ORDER_FULFILLMENT.md](../backend/phases/phase-02-order-fulfillment.md).

Phase 3 đã chuẩn hóa response contract, pagination metadata, structured Joi errors và validation body/query/params; frontend hooks đã chuyển sang contract duy nhất. Backend 25 files/88 tests và frontend 14 files/20 tests xanh; lint/build đạt. DB-dependent API paths chưa chạy vì không có database test cô lập. Bằng chứng tại [PHASE3_RESPONSE_VALIDATION.md](../backend/phases/phase-03-response-validation.md).

Phase 4 đã khóa RBAC master-data, kiểm chứng ownership/filter override và thêm public Product whitelist. Backend 26 files/102 tests và frontend 14 files/20 tests xanh; lint exit 0 với 30 warning legacy; production build 2749 modules thành công. DB-dependent integration chưa chạy vì không có database test cô lập. Bằng chứng tại [PHASE4_RBAC_PROJECTION.md](../backend/phases/phase-04-rbac-projection.md).
Phase 5 đã hoàn tất Order integrity/concurrency và deepen Order intake Module. Backend 32 files/113 tests, frontend 14 files/20 tests và Prisma schema validation xanh; lint exit 0 với 30 warning legacy; production build 2749 modules thành công. Migration uniqueness/index/drop PaymentTransaction chưa apply vì không có database test cô lập. Bằng chứng tại [PHASE5_ORDER_INTEGRITY.md](../backend/phases/phase-05-order-integrity.md).


Phase 6 đã hoàn tất query performance/locality: recipe query của inventory deduction giảm từ N query theo Order item xuống đúng 1 bulk query; Error Module thay 110 plain-object throws. Gate: backend 35 files/121 tests, ESLint 0 lỗi; frontend 14 files/20 tests, lint exit 0 với 30 warning legacy; production build 2749 modules trong 1.30s. Không chạy PostgreSQL integration do thiếu `DATABASE_URL_TEST`. Bằng chứng tại [PHASE6_QUERY_LOCALITY.md](../backend/phases/phase-06-query-locality.md).

## Upgrade Phase 7 — Auth session đã hoàn tất trong workspace

- Auth session Module có Interface nhỏ và Redis/Memory Adapter; Redis-specific key/Lua complexity nằm trong Adapter.
- Refresh token opaque được hash, có TTL, rotation/replay protection; login/refresh/logout dùng HttpOnly/SameSite cookie.
- Account lock/delete và password change thu hồi mọi session; register/login/refresh/authenticated traffic có rate-limit scope riêng.
- Frontend dùng credential cookie, single-flight refresh cho 401 và logout backend trước khi xóa local auth state.
- Gate: backend 52 files/138 tests; frontend 16 files/23 tests; cả hai lint exit 0; production build 2749 modules trong 1.45s.
- Redis live và PostgreSQL integration chưa chạy vì chưa có test infrastructure cô lập. Bằng chứng: [PHASE7_AUTH_SESSION.md](../backend/phases/phase-07-auth-session.md).

Phase 8 và Phase 9 đã hoàn tất trong workspace.
## Upgrade Phase 8 — Storage Module đã hoàn tất trong workspace

- Interface `upload/delete/publicUrl` có hai Adapter thật: Local filesystem và Supabase.
- Product, PaymentAccount và multipart middleware không còn biết provider; cấu hình qua `STORAGE_PROVIDER=local|supabase`.
- UUID filename, MIME + magic-byte + actual-buffer-size validation và traversal protection đã có test.
- Local integration dùng temp directory/HTTP thật; Product persistence failure được chứng minh không để lại orphan local file.
- Gate: backend 60 files/154 tests; frontend 16 files/23 tests; cả hai lint exit 0; production build 2749 modules trong 1.36s.
- Supabase live và PostgreSQL integration chưa chạy. Bằng chứng: [PHASE8_STORAGE_MODULE.md](../backend/phases/phase-08-storage.md).

Phase 9 đã hoàn tất; bằng chứng tại [PHASE9_REALTIME_DELIVERY.md](../backend/phases/phase-09-realtime.md).
## Upgrade Phase 9 — Realtime Delivery đã hoàn tất trong workspace

- Socket handshake bắt buộc access JWT và dùng cùng Access Policy Module với HTTP `protect/authorize`.
- Room `user:<id>` và `staff` được kiểm thử qua Socket.IO server/client thật trên localhost với Prisma test double cô lập.
- `order:new`/`order:statusUpdated` chỉ tới owner + staff; Table/Stock chỉ tới staff; payload là whitelist DTO.
- Frontend store xử lý structured `connect_error`; source hiện là authenticated server-push, không phải two-way realtime.
- Gate: backend 64 files/161 tests; frontend 17 files/24 tests; lint exit 0 với 30 warning legacy; production build 2749 modules trong 1.55s.
- Browser E2E, reverse proxy/TLS và PostgreSQL integration chưa chạy. Bằng chứng: [PHASE9_REALTIME_DELIVERY.md](../backend/phases/phase-09-realtime.md).

Phase 10 đã hoàn tất phần code/component/lint/build nhưng browser E2E gate còn mở vì phiên đánh giá không có browser runtime. Gate hiện tại: frontend 23 files/32 tests, lint exit 0 với 30 warning legacy, production build 2751 modules; entry JS giảm từ 1,943,794 xuống 350,188 bytes. Bằng chứng tại [PHASE10_FRONTEND_QUALITY.md](./phase-10-frontend-quality.md).
