# POS Backend - Kế hoạch triển khai hoàn chỉnh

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
│   │   ├── paymentController.js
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
│   │   ├── paymentService.js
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
│   │   ├── paymentRoutes.js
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
DATABASE_URL="postgresql://postgres.xxx:[PASSWORD]@aws-1-ap-southeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres.xxx:[PASSWORD]@aws-1-ap-southeast-1.pooler.supabase.com:5432/postgres"

# JWT
JWT_SECRET="your_jwt_secret_key"
JWT_EXPIRES_IN="15m"
JWT_REFRESH_SECRET="your_refresh_secret_key"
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
| PATCH | `/:id/roles` | ADMIN | Gán roles cho user |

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
| Method | Endpoint | Role | Mô tả |
|--------|----------|------|-------|
| POST | `/` | Auth | Tạo thanh toán |
| PATCH | `/:id/confirm` | ADMIN/STAFF | Xác nhận thanh toán |
| GET | `/order/:orderId` | ADMIN/STAFF | Payments của đơn |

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

### ⬜ Phase 3 — Products & Categories (~7 files)
- [ ] `categoryService`, `categoryController`, `categoryRoutes`
- [ ] `productService`, `productController`, `productRoutes`
- [ ] `uploadMiddleware`

### ⬜ Phase 4 — Orders & Payments (~16 files)
- [ ] `tableService`, `tableController`, `tableRoutes`
- [ ] `couponService`, `couponController`, `couponRoutes`
- [ ] `addressService`, `addressController`, `addressRoutes`
- [ ] `orderService`, `orderController`, `orderRoutes`
- [ ] `paymentService`, `paymentController`, `paymentRoutes`
- [ ] `utils/orderCode.js`

### ⬜ Phase 5 — Inventory & Finance (~9 files)
- [ ] `ingredientService`, `ingredientController`, `ingredientRoutes`
- [ ] `stockService`, `stockController`, `stockRoutes`
- [ ] `cashService`, `cashController`, `cashRoutes`

### ⬜ Phase 6 — Dashboard & Realtime (~4 files)
- [ ] `dashboardService`, `dashboardController`, `dashboardRoutes`
- [ ] `socket/index.js`
- [ ] `routes/index.js`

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