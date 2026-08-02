# Phase 4 — RBAC và Public Data Projection

> **Status:** Historical
> **Primary ownership:** Backend
> **Cross-stack impact:** Yes
> **Current reference:** [Current documentation](../../../README.md)
> Metrics, limits, and conclusions below are historical snapshots. Current documentation takes precedence.

**Trạng thái:** Hoàn tất trong workspace ngày 2026-07-24. Dừng trước Phase 5 để chờ xác nhận.

## 1. Phạm vi đã thực hiện

- Khóa mọi mutation Category về `ADMIN` theo glossary master-data.
- Kiểm chứng authorization qua HTTP cho anonymous, `USER`, `STAFF`, `ADMIN` và tài khoản `USER+STAFF`.
- Kiểm chứng `USER` chỉ nhận Order/Address của chính mình.
- Từ chối query `customerId` do client gửi tới `GET /orders` trước khi gọi persistence.
- Tạo whitelist DTO `toPublicProduct`/`toPublicProducts` làm boundary duy nhất cho hai public Product endpoint.
- Không chạy DB integration/E2E vì workspace chưa có `DATABASE_URL_TEST` trỏ tới PostgreSQL test cô lập.

## 2. RED → GREEN

### 2.1 Category master-data

Before:

```js
router.post('/', authorize('ADMIN', 'STAFF'), ...);
router.put('/:id', authorize('ADMIN', 'STAFF'), ...);
router.delete('/:id', authorize('ADMIN', 'STAFF'), ...);
```

RED thực tế:

```text
POST /api/v1/categories 400
expected 400 to be 403
Test Files 1 failed (1)
Tests 1 failed (1)
```

Nguyên nhân: `STAFF` đi qua authorization và chỉ bị Joi chặn ở body rỗng.

After:

```js
router.post('/', authorize('ADMIN'), ...);
router.put('/:id', authorize('ADMIN'), ...);
router.delete('/:id', authorize('ADMIN'), ...);
```

GREEN: `STAFF`, `USER` và `USER+STAFF` nhận `403`; `ADMIN` đi qua authorization và nhận `400` từ body cố ý không hợp lệ. `STAFF`/`ADMIN`/`USER+STAFF` vẫn đi qua route vận hành Stock Import.

### 2.2 Public Product projection

Before:

```js
return product;
```

RED thực tế khi persistence adapter cố ý trả thêm dữ liệu nội bộ:

```text
GET /api/v1/products/7 200
Received: costPerUnit, deletedAt, productIngredients[].ingredient.costPerUnit
Tests 1 failed | 12 passed
```

After:

```js
return toPublicProduct(product);
return { products: toPublicProducts(products), total };
```

Whitelist public chỉ có `id`, `categoryId`, `name`, `description`, `price`, `status`, `imageUrl`, `createdAt`, `updatedAt`, `category`. Recipe, Ingredient, cost và soft-delete metadata không thể lọt qua dù persistence query sau này bị mở rộng.

## 3. Ownership và query override

Các HTTP characterization tests đã xác minh:

- `GET /orders?customerId=999` của `USER` trả `400`; Order query không chạy.
- `GET /orders` của `USER` chỉ trả records có `customerId` bằng identity trong JWT.
- `GET /orders/:id` khác chủ trả `403`.
- `GET /addresses` chỉ trả records có `userId` bằng identity trong JWT.
- `DELETE /addresses/:id` khác chủ trả `404`.
- Tài khoản `USER+STAFF` dùng quyền STAFF trên Order/Stock, nhưng vẫn không được mutate Category vì route chỉ cho `ADMIN`.

### Ma trận hành vi đã kiểm chứng

| Actor | Category mutation | Stock Import | Order visibility | Public Product |
|---|---:|---:|---|---|
| Anonymous | 401 | 401 | 401 | Whitelist DTO |
| USER | 403 | 403 | Chỉ own | Whitelist DTO |
| STAFF | 403 | Allowed | Toàn cửa hàng | Whitelist DTO |
| ADMIN | Allowed | Allowed | Toàn cửa hàng | Whitelist DTO |
| USER+STAFF | 403 | Allowed | Toàn cửa hàng theo STAFF | Whitelist DTO |

`Allowed` được test an toàn bằng việc authorization cho request đi tiếp tới Joi và nhận `400` từ body rỗng; controller/persistence không chạy.

## 4. Gate đã chạy

```text
Backend npm test
Test Files 26 passed (26)
Tests 102 passed (102)
Duration 3.76s

Frontend npm test
Test Files 14 passed (14)
Tests 20 passed (20)
Duration 13.51s

Frontend npm run lint
Exit code 0
30 warning legacy; không có warning từ file Phase 4

Frontend npm run build
2749 modules transformed
JS 1,943.04 kB (gzip 525.56 kB)
built in 1.37s
```

Hai lần build trong sandbox thất bại trước compile vì native Tailwind/Vite process bị `spawn EPERM`; cùng lệnh chạy ngoài sandbox thành công. Đây là giới hạn execution environment, không phải source failure.

## 5. File tạo/sửa

- Tạo `pos-backend/src/domain/publicProduct.js`.
- Tạo `pos-backend/tests/rbacHttpMatrix.test.js`.
- Sửa `pos-backend/src/routes/categoryRoutes.js`.
- Sửa `pos-backend/src/services/productService.js`.
- Cập nhật `CONTEXT.md`, `docs/API.md`, `docs/BUSINESS_LOGIC.md`, `docs/GLOSSARY.md`, `docs/PLAN_SPRINT12.md`, `pos-frontend/planfe.md`, `pos-frontend/FRONTEND_CONTEXT.md`.

## 6. Giới hạn và technical debt còn lại

- Chưa chạy CRUD/integration trên database test thật; Prisma được mock ở external persistence boundary trong HTTP suite Phase 4.
- Authorization vẫn là route-level role union; policy module dùng chung cho HTTP/Socket thuộc Phase 9.
- Query concurrency và idempotency của Order/Coupon/Table thuộc Phase 5.
- Initial frontend JS chunk vẫn vượt 500 kB; xử lý ở Phase 10.
