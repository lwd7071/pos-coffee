# POS Backend - Kế hoạch triển khai hoàn chỉnh

> **Status:** Historical
> **Primary ownership:** Project
> **Cross-stack impact:** Yes
> **Current reference:** [Current documentation](../README.md)
> Metrics, limits, and conclusions below are historical snapshots. Current documentation takes precedence.

## RUNTIME PAYMENT CONTRACT (2026-07-26)

Current runtime supports only `CASH` and `BANKING`. `BANKING` uses a static bank QR and manual STAFF/ADMIN confirmation; there is no gateway, redirect, webhook/IPN. Every MoMo/VNPay/AIO/QuickPay description below is a superseded historical record, not a current capability. The DB enum keeps legacy values for historical reads and may only be changed by a separate migration.


## Tổng quan

Xây dựng backend API cho hệ thống **POS & Quản lý Cửa hàng** với:

- **Runtime**: Node.js + Express.js
- **ORM**: Prisma
- **Database**: PostgreSQL (Supabase Cloud)
- **Auth**: JWT (bcrypt + jsonwebtoken)
- **Upload**: Multer + Supabase Storage
- **Realtime**: Socket.IO
- **Validate**: Joi
- **Deploy**: Render

---

## Cây thư mục

```
pos-backend/
├── prisma/
│   └── schema.prisma
├── src/
│   ├── config/
│   │   ├── prisma.js              # Prisma Client singleton
│   │   ├── supabase.js            # Supabase Storage client
│   │   └── socket.js              # Socket.IO config
│   │
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── userController.js
│   │   ├── roleController.js
│   │   ├── productController.js
│   │   ├── categoryController.js
│   │   ├── orderController.js
│   │   ├── tableController.js
│   │   ├── couponController.js
│   │   ├── addressController.js
│   │   ├── cashController.js
│   │   ├── ingredientController.js
│   │   ├── stockController.js
│   │   └── dashboardController.js
│   │
│   ├── services/
│   │   ├── authService.js
│   │   ├── userService.js
│   │   ├── roleService.js
│   │   ├── productService.js
│   │   ├── categoryService.js
│   │   ├── orderService.js
│   │   ├── tableService.js
│   │   ├── couponService.js
│   │   ├── addressService.js
│   │   ├── cashService.js
│   │   ├── ingredientService.js
│   │   ├── stockService.js
│   │   └── dashboardService.js
│   │
│   ├── middlewares/
│   │   ├── authMiddleware.js      # verify JWT → attach req.user
│   │   ├── roleMiddleware.js      # kiểm tra role ADMIN/STAFF/USER
│   │   ├── uploadMiddleware.js    # multer config
│   │   ├── validateMiddleware.js  # Joi validation
│   │   └── errorMiddleware.js     # global error handler
│   │
│   ├── routes/
│   │   ├── index.js               # gom tất cả → /api/v1
│   │   ├── authRoutes.js
│   │   ├── userRoutes.js
│   │   ├── roleRoutes.js
│   │   ├── productRoutes.js
│   │   ├── categoryRoutes.js
│   │   ├── orderRoutes.js
│   │   ├── tableRoutes.js
│   │   ├── couponRoutes.js
│   │   ├── addressRoutes.js
│   │   ├── cashRoutes.js
│   │   ├── ingredientRoutes.js
│   │   ├── stockRoutes.js
│   │   └── dashboardRoutes.js
│   │
│   ├── utils/
│   │   ├── response.js            # format response chuẩn
│   │   ├── pagination.js          # helper phân trang
│   │   ├── orderCode.js           # generate mã đơn hàng
│   │   └── constants.js           # enum values, magic numbers
│   │
│   └── socket/
│       └── index.js               # Socket.IO event handlers
│
├── uploads/                       # file tạm trước khi upload Supabase
├── .env
├── .gitignore
└── app.js                         # entry point
```

---

## Biến môi trường (.env)

```dotenv
# Server
PORT=3000
NODE_ENV=development

# Database
DATABASE_URL="<postgresql-pooled-url>"
DIRECT_URL="<postgresql-direct-url>"

# JWT
JWT_SECRET=<random-secret>
JWT_EXPIRES_IN="15m"
JWT_REFRESH_SECRET=<random-refresh-secret>
JWT_REFRESH_EXPIRES_IN="7d"

# Supabase Storage
SUPABASE_URL="https://xxx.supabase.co"
SUPABASE_SECRET_KEY="sb_secret_..."
SUPABASE_BUCKET="pos-images"
```

---

## Danh sách APIs

### Auth `/api/v1/auth`
| Method | Endpoint | Role | Mô tả |
|--------|----------|------|-------|
| POST | `/register` | Public | Đăng ký |
| POST | `/login` | Public | Đăng nhập |
| POST | `/refresh` | Public | Refresh token |
| POST | `/logout` | Auth | Đăng xuất |
| GET | `/me` | Auth | Thông tin user hiện tại |

### Users `/api/v1/users`
| Method | Endpoint | Role | Mô tả |
|--------|----------|------|-------|
| GET | `/` | ADMIN | Danh sách users |
| GET | `/:id` | ADMIN | Chi tiết user |
| PUT | `/:id` | ADMIN | Cập nhật user |
| DELETE | `/:id` | ADMIN | Soft delete user |
| POST | `/:id/roles` | ADMIN | Gán roles cho user |


### Roles `/api/v1/roles`
| Method | Endpoint | Role | Mô tả |
|--------|----------|------|-------|
| GET | `/` | ADMIN | Danh sách roles |
| POST | `/` | ADMIN | Tạo role |
| PUT | `/:id` | ADMIN | Sửa role |

### Categories `/api/v1/categories`
| Method | Endpoint | Role | Mô tả |
|--------|----------|------|-------|
| GET | `/` | Public | Danh sách |
| POST | `/` | ADMIN | Tạo |
| PUT | `/:id` | ADMIN | Sửa |
| DELETE | `/:id` | ADMIN | Soft delete |

### Products `/api/v1/products`
| Method | Endpoint | Role | Mô tả |
|--------|----------|------|-------|
| GET | `/` | Public | Danh sách (filter, sort, pagination) |
| GET | `/:id` | Public | Chi tiết (kèm ingredients) |
| POST | `/` | ADMIN | Tạo + upload ảnh |
| PUT | `/:id` | ADMIN | Sửa |
| DELETE | `/:id` | ADMIN | Soft delete |
| PUT | `/:id/ingredients` | ADMIN | Cập nhật recipe |

### Tables `/api/v1/tables`
| Method | Endpoint | Role | Mô tả |
|--------|----------|------|-------|
| GET | `/` | ADMIN/STAFF | Danh sách bàn |
| POST | `/` | ADMIN | Tạo bàn |
| PUT | `/:id` | ADMIN | Sửa bàn |
| PATCH | `/:id/status` | ADMIN/STAFF | Cập nhật trạng thái |
| DELETE | `/:id` | ADMIN | Xóa bàn |

### Coupons `/api/v1/coupons`
| Method | Endpoint | Role | Mô tả |
|--------|----------|------|-------|
| GET | `/` | ADMIN | Danh sách |
| POST | `/` | ADMIN | Tạo coupon |
| PUT | `/:id` | ADMIN | Sửa coupon |
| DELETE | `/:id` | ADMIN | Xóa coupon |
| POST | `/validate` | Auth | Validate mã coupon |

### Orders `/api/v1/orders`
| Method | Endpoint | Role | Mô tả |
|--------|----------|------|-------|
| GET | `/` | ADMIN/STAFF | Danh sách (filter, pagination) |
| GET | `/:id` | ADMIN/STAFF | Chi tiết (items, payments, history) |
| POST | `/` | Auth | Tạo đơn |
| PATCH | `/:id/status` | ADMIN/STAFF | Cập nhật trạng thái |
| GET | `/:id/history` | ADMIN/STAFF | Lịch sử trạng thái |

### Payments `/api/v1/payments`
> ⚠️ **ĐÃ NGỪNG SỬ DỤNG**: Các route MoMo API Sandbox trực tiếp đã ngưng sử dụng và được chuyển sang `/api/v1/payment-accounts`.

### Payment Accounts `/api/v1/payment-accounts` (Sprint 9)
| Method | Endpoint | Role | Mô tả |
|--------|----------|------|-------|
| GET | `/` | ADMIN | Lấy danh sách tài khoản nhận tiền |
| GET | `/active` | Public/Staff | Lấy tài khoản active theo type (`MOMO`/`BANKING`) |
| POST | `/` | ADMIN | Tạo mới tài khoản nhận tiền + upload QR |
| PUT | `/:id` | ADMIN | Cập nhật tài khoản + dọn QR cũ trên Supabase |
| DELETE | `/:id` | ADMIN | Xóa tài khoản nhận tiền + dọn QR cũ |


### Addresses `/api/v1/addresses`
| Method | Endpoint | Role | Mô tả |
|--------|----------|------|-------|
| GET | `/` | Auth | Danh sách địa chỉ của user |
| POST | `/` | Auth | Thêm địa chỉ |
| PUT | `/:id` | Auth | Sửa địa chỉ |
| DELETE | `/:id` | Auth | Xóa địa chỉ |
| PATCH | `/:id/default` | Auth | Đặt làm mặc định |

### Cash Transactions `/api/v1/cash-transactions`
| Method | Endpoint | Role | Mô tả |
|--------|----------|------|-------|
| GET | `/` | ADMIN/STAFF | Danh sách thu/chi |
| POST | `/` | ADMIN/STAFF | Tạo khoản thu/chi |
| GET | `/summary` | ADMIN | Tổng hợp quỹ |
| GET | `/expense-categories` | ADMIN/STAFF | Danh sách loại chi phí |
| POST | `/expense-categories` | ADMIN | Tạo loại chi phí |

### Ingredients `/api/v1/ingredients`
| Method | Endpoint | Role | Mô tả |
|--------|----------|------|-------|
| GET | `/` | ADMIN/STAFF | Danh sách nguyên liệu |
| POST | `/` | ADMIN | Tạo nguyên liệu |
| PUT | `/:id` | ADMIN | Sửa nguyên liệu |
| DELETE | `/:id` | ADMIN | Soft delete |
| GET | `/low-stock` | ADMIN/STAFF | Cảnh báo tồn kho thấp |

### Stock `/api/v1/stock`
| Method | Endpoint | Role | Mô tả |
|--------|----------|------|-------|
| POST | `/imports` | ADMIN/STAFF | Nhập kho |
| GET | `/imports` | ADMIN/STAFF | Lịch sử nhập kho |
| POST | `/adjustments` | ADMIN | Điều chỉnh tồn kho |
| GET | `/adjustments` | ADMIN | Lịch sử điều chỉnh |

### Dashboard `/api/v1/dashboard`
| Method | Endpoint | Role | Mô tả |
|--------|----------|------|-------|
| GET | `/overview` | ADMIN | Tổng quan hôm nay |
| GET | `/revenue` | ADMIN | Doanh thu theo ngày/tuần/tháng |
| GET | `/top-products` | ADMIN | Top sản phẩm bán chạy |
| GET | `/order-stats` | ADMIN | Thống kê đơn theo trạng thái |

---

## Business Logic quan trọng

### Tạo đơn hàng
1. Validate products → lấy `unit_price` từ DB
2. Validate coupon (nếu có) → hạn, usage_limit, min_order_value
3. Tính `subtotal`, `discount_amount`, `total`
4. Tạo `order` + `order_items` trong **Prisma transaction**
5. Nếu `IN_STORE` → gán `table_id`, cập nhật bàn → OCCUPIED
6. Nếu `ONLINE` → gán `address_id`
7. Ghi `order_status_history` (PENDING)
8. Nếu có coupon → ghi `coupon_usages`, tăng `used_count`
9. **Emit socket** `order:new`

### Cập nhật trạng thái đơn
1. Validate transition: PENDING→PROCESSING→COMPLETED hoặc →CANCELLED
2. Ghi `order_status_history`
3. Nếu COMPLETED → tạo `cash_transaction` (INCOME)
4. Nếu COMPLETED + IN_STORE → trừ nguyên liệu, bàn → AVAILABLE
5. **Emit socket** `order:statusUpdated`

### Soft Delete
- Bảng: `users`, `categories`, `products`, `ingredients`
- Query mặc định: `WHERE deleted_at IS NULL`

---

## Socket.IO Events

| Event | Direction | Mô tả |
|-------|-----------|-------|
| `order:new` | Server → Staff | Đơn hàng mới |
| `order:statusUpdated` | Server → All | Trạng thái đơn thay đổi |
| `table:statusUpdated` | Server → All | Trạng thái bàn thay đổi |
| `stock:lowAlert` | Server → Admin | Cảnh báo tồn kho thấp |

---

## Thứ tự triển khai

### ✅ Phase 0 — Setup (Xong)
- [x] Tạo Supabase project
- [x] Chạy SQL tạo 19 bảng
- [x] Setup Node.js + cài packages
- [x] Cấu hình Prisma + kết nối Supabase
- [x] Generate Prisma Client

### 🔄 Phase 1 — Foundation (~8 files)
- [x] `app.js` — Express + Socket.IO entry point
- [x] `src/config/prisma.js`
- [x] `src/config/supabase.js`
- [x] `src/config/socket.js`
- [x] `src/utils/response.js`
- [x] `src/utils/pagination.js`
- [x] `src/utils/constants.js`
- [x] `src/middlewares/errorMiddleware.js`

### ✅ Phase 2 — Auth & Users (~13 files)

#### Config & Seed
- [x] `src/config/seed.js` — tạo sẵn 3 roles (ADMIN, STAFF, USER) khi app khởi động

#### Middlewares
- [x] `src/middlewares/authMiddleware.js` — verify JWT → attach req.user
- [x] `src/middlewares/roleMiddleware.js` — kiểm tra role ADMIN/STAFF/USER
- [x] `src/middlewares/validateMiddleware.js` — validate request bằng Joi

#### Services
- [x] `src/services/authService.js`
  - [x] register() — đăng ký, user đầu tiên tự động thành ADMIN
  - [x] login() — đăng nhập, trả về JWT
  - [x] getMe() — lấy thông tin user hiện tại
  - [x] logout() — đăng xuất (stateless)
- [x] `src/services/userService.js`
  - [x] getUsers() — danh sách users (phân trang, tìm kiếm)
  - [x] getUserById() — chi tiết user kèm roles
  - [x] updateUser() — cập nhật thông tin
  - [x] deleteUser() — soft delete
  - [x] assignRoles() — gán roles cho user
- [x] `src/services/roleService.js`
  - [x] getRoles() — danh sách roles
  - [x] createRole() — tạo role mới
  - [x] updateRole() — cập nhật role

#### Controllers
- [x] `src/controllers/authController.js`
- [x] `src/controllers/userController.js`
- [x] `src/controllers/roleController.js`

#### Routes
- [x] `src/routes/authRoutes.js` — /api/v1/auth
- [x] `src/routes/userRoutes.js` — /api/v1/users
- [x] `src/routes/roleRoutes.js` — /api/v1/roles
- [x] `src/routes/index.js` — gom tất cả routes

#### App.js
- [x] Import routes từ src/routes/index.js
- [x] Gọi seedRoles() khi khởi động

### ✅ Phase 3 — Products & Categories (~7 files)
- [x] `categoryService`, `categoryController`, `categoryRoutes` (kèm `categoryValidation`)
- [x] `productService`, `productController`, `productRoutes` (kèm `productValidation`)
- [x] `uploadMiddleware` (tích hợp Multer & Supabase Storage)

### ✅ Phase 4 — Orders & Payments (Hoàn thành)

#### Cơ sở hạ tầng & Tiện ích (Utils)
- [x] `src/utils/orderCode.js` — Tạo mã đơn hàng tự động (Ví dụ: `ORD-YYYYMMDD-XXXXXX` sử dụng crypto ngẫu nhiên)

#### Bàn ăn, Coupon, Địa chỉ & Đơn hàng
- [x] `tableService`, `tableController`, `tableRoutes` — Quản lý bàn ăn và trạng thái (AVAILABLE, OCCUPIED)
- [x] `couponService`, `couponController`, `couponRoutes` — Mã giảm giá, kiểm tra hạn dùng, giới hạn sử dụng
- [x] `addressService`, `addressController`, `addressRoutes` — Địa chỉ nhận hàng của khách hàng
- [x] `orderService`, `orderController`, `orderRoutes` — Tạo đơn hàng, cập nhật trạng thái đơn

#### Module thanh toán MoMo (Đã hoàn thành)
- [x] Database Schema: Model `PaymentTransaction` lưu log giao dịch MoMo để đối soát và chống trùng lặp (idempotency). Đã đồng bộ vào cơ sở dữ liệu (`prisma db push`).
- [x] `src/services/momoService.js`
  - [x] `createAioPayment()` — Tạo link thanh toán MoMo AIO (Capture Wallet) cho đơn hàng online, lưu log `OUTBOUND`.
  - [x] `processQuickPay()` — Thanh toán tại quầy bằng cách quét mã thanh toán MoMo của khách hàng (QuickPay), lưu log `OUTBOUND`, hoàn tất đơn hàng đồng bộ nếu thành công.
- [x] `src/services/paymentService.js`
  - [x] `verifyIpnSignature()` — Xác thực chữ ký SHA256 từ MoMo IPN gửi đến để đảm bảo an toàn.
  - [x] `completeMoMoPayment()` — Xử lý nghiệp vụ thanh toán (atomic transaction): cập nhật Payment & Order sang `COMPLETED`, ghi lịch sử trạng thái, tạo giao dịch dòng tiền `INCOME`, tự động khấu trừ tồn kho nguyên liệu dựa trên công thức món ăn (recipe), và giải phóng bàn ăn (nếu đơn `IN_STORE`).
  - [x] `handleMoMoIPN()` — Xử lý Webhook (IPN) từ MoMo gửi về bất đồng bộ, kiểm tra trùng lặp giao dịch (idempotency check), cập nhật trạng thái đơn hàng.
- [x] `src/controllers/momoController.js` — Express Controllers nhận request thanh toán online, IPN callback, và QuickPay.
- [x] `src/routes/paymentRoutes.js` — Khai báo các API endpoints: `/api/v1/payments/momo/create`, `/momo/ipn`, `/momo/quickpay`.
- [x] Unit Tests: Đã viết các test cases kiểm thử tự động tại `tests/momoService.test.js`, `tests/paymentService.test.js`, `tests/harness.test.js`.
- [x] Tài liệu hướng dẫn kiểm thử: Quy trình đối soát kiểm thử MoMo Sandbox tại `docs/momo-sandbox-checks.md`.

#### CashTransaction (Ghi nhận dòng tiền - Hoàn thành một phần)
- [x] Database Schema: Model `CashTransaction` và `ExpenseCategory` đã có trong Prisma schema
- [x] **Tự động ghi INCOME khi đơn hàng hoàn thành**: Logic đã được tích hợp trong `orderService.createOrder()` (cho IN_STORE + CASH) và `paymentService.completeMoMoPayment()` (cho MOMO payments)
  - Tự động tạo bản ghi `CashTransaction` type `INCOME` khi Order chuyển sang `COMPLETED`
  - Liên kết với `orderId` và ghi nhận đúng `paymentMethod` (CASH/MOMO/BANKING)
- [ ] **API CRUD thủ công cho CashTransaction**: Chưa implement
  - `cashService.js`, `cashController.js`, `cashRoutes.js` — Files tồn tại nhưng EMPTY
  - Chưa có endpoint để nhân viên tạo khoản chi (`EXPENSE`) thủ công
  - Chưa có endpoint `/summary` để xem tổng hợp quỹ thu/chi
  - Chưa có endpoint quản lý `ExpenseCategory`

#### Socket.IO Realtime Events
- [x] `order:new` — Phát khi có đơn hàng mới
- [x] `order:statusUpdated` — Phát khi trạng thái đơn thay đổi
- [x] `table:statusUpdated` — Đã implement ở Phase 6 (phát từ tableService, orderService và paymentService)
- [x] `stock:lowAlert` — Đã implement ở Phase 6 (phát qua checkAndEmitStockAlerts ở orderService)


### ✅ Phase 5 — Inventory & Finance (Hoàn thành)

Database schema và toàn bộ service/controller/routes implementation cho Phase 5 đã hoàn chỉnh.

#### Quản lý Nguyên liệu (Ingredients)
- [x] `ingredientService.js` — CRUD nguyên liệu, thiết lập hạn mức cảnh báo tồn kho tối thiểu (`minStock`)
  - [x] `getIngredients()`, `createIngredient()`, `updateIngredient()`, `deleteIngredient()` (soft delete có kiểm tra ràng buộc công thức sản phẩm)
  - [x] `getLowStockIngredients()` — Lấy danh sách nguyên liệu có `currentStock < minStock`
- [x] `ingredientController.js`, `ingredientRoutes.js`, `ingredientValidation.js`

#### Nhập kho & Điều chỉnh (Stock Management)
- [x] `stockService.js` — Quản lý nhập kho và điều chỉnh tồn kho trong transaction
  - [x] `createStockImport()` — Nhập hàng từ nhà cung cấp (cập nhật currentStock, lưu log nhập kho)
  - [x] `getStockImports()` — Lịch sử nhập kho
  - [x] `createStockAdjustment()` — Điều chỉnh tồn kho thủ công (kiểm kho, hao hụt, hủy hàng, chặn tồn kho < 0, bắt buộc có lý do)
  - [x] `getStockAdjustments()` — Lịch sử điều chỉnh
- [x] `stockController.js`, `stockRoutes.js`, `stockValidation.js`

#### Quản lý Thu Chi thủ công (CashTransaction CRUD)
- [x] `cashService.js` — Quản lý dòng tiền thu/chi vận hành thủ công ngoài đơn hàng
  - [x] `getCashTransactions()` — Danh sách giao dịch thu/chi
  - [x] `createCashTransaction()` — Tạo khoản thu/chi thủ công (EXPENSE: điện nước, lương; INCOME khác ngoài đơn hàng)
  - [x] `getCashTransactionsSummary()` — Tổng hợp quỹ (tổng thu, tổng chi, net profit, phân nhóm theo paymentMethod và ExpenseCategory)
  - [x] `getExpenseCategories()`, `createExpenseCategory()` — Quản lý loại chi phí
- [x] `cashController.js`, `cashRoutes.js`, `cashValidation.js`

#### Tích hợp với Order flow (Đã hoàn thành trong Phase 4)
- [x] Khấu trừ tồn kho nguyên liệu khi đơn hàng `COMPLETED` — Đã implement
- [x] Ghi nhận `CashTransaction` INCOME khi đơn hàng `COMPLETED` — Đã implement
- [x] Phát socket event `stock:lowAlert` khi `currentStock < minStock` sau khi khấu trừ kho (Đã hoàn thành ở Phase 6)


### ✅ Phase 6 — Dashboard & Realtime (Hoàn thành)
- [x] `dashboardService`, `dashboardController`, `dashboardRoutes`, `dashboardValidation` — API báo cáo admin (today overview, revenue stats theo period daily/weekly/monthly, top products giới hạn max 50, order stats)
- [x] `socket/index.js` — Cấu hình Socket.IO tích hợp, lắng nghe kết nối và xử lý sự kiện
- [x] `routes/index.js` — Đăng ký dashboardRoutes vào hệ thống endpoint của API v1

### ✅ Sprint 10 — Công thức chế biến & Trừ kho tự động theo Đơn vị cơ sở (Hoàn thành 100%)
- [x] **Base Unit Core System**: Giữ toàn bộ dữ liệu tồn kho (`currentStock`, `minStock`) và định lượng (`quantityUsed`) theo Đơn vị cơ sở (`g`, `ml`, `cái`...). Không đổi Prisma schema.
- [x] **Single Atomic Transaction Product & Recipe Mutations**: `POST /products` và `PUT /products/:id` nhận mảng `ingredients` từ `multipart/form-data` qua middleware `parseJsonField` và cập nhật sản phẩm + công thức trong 1 transaction nguyên tử.
- [x] **Recipe Status Rules**: Bắt buộc món `ACTIVE` và `OUT_OF_STOCK` phải có ít nhất 1 dòng nguyên liệu trừ kho. Món `DISCONTINUED` được phép rỗng.
- [x] **Centralized Stock Guard & Aggregation (`deductStockForOrder`)**: Gộp tổng nhu cầu nguyên liệu theo `ingredientId` cho toàn bộ đơn hàng. Chặn hoàn tất đơn (ném HTTP 400) nếu bất kỳ nguyên liệu nào không đủ tồn kho.
- [x] **Runtime Safety Gate**: Chặn tạo/hoàn tất đơn đối với món `ACTIVE`/`OUT_OF_STOCK` chưa được cấu hình công thức trong DB.
- [x] **ADMIN-only Security Lock**: Khóa chặt các API tạo/sửa/xóa sản phẩm và công thức cho vai trò `ADMIN`.
- [x] **Frontend UI & Packaging Calculator**: `ProductForm.jsx` hỗ trợ quản lý công thức, tính COGS ước tính tự động. `StockImport.jsx` hỗ trợ công cụ quy đổi bao bì tạm thời. `IngredientList.jsx` & `IngredientFormModal.jsx` cung cấp CRUD nguyên liệu master.
- [x] **Audit & Automated Verification**: Historical local artifact `scratch/test_sprint10_e2e.js` was removed after verification; the recorded result is retained.

### ⬜ Phase 7 — Hoàn thiện
- [ ] Deploy lên Render
- [ ] Viết README
- [ ] Git commit sạch


---

## Format Response chuẩn

```json
// Success
{
  "success": true,
  "message": "Lấy danh sách thành công",
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 100,
    "totalPages": 10
  }
}

// Error
{
  "success": false,
  "message": "Không tìm thấy sản phẩm",
  "error": "NOT_FOUND"
}
```

---

## Packages đã cài

```json
{
  "dependencies": {
    "express": "^4.x",
    "prisma": "^5.x",
    "@prisma/client": "^5.x",
    "dotenv": "^16.x",
    "bcrypt": "^5.x",
    "jsonwebtoken": "^9.x",
    "cors": "^2.x",
    "helmet": "^7.x",
    "morgan": "^1.x",
    "multer": "^1.x",
    "socket.io": "^4.x",
    "@supabase/supabase-js": "^2.x",
    "joi": "^17.x"
  },
  "devDependencies": {
    "nodemon": "^3.x"
  }
}
```

---

## Verification sau mỗi phase

```bash
node app.js              # server khởi động không lỗi
npx prisma studio        # kiểm tra data trong DB
# Test API bằng Thunder Client / Postman
```