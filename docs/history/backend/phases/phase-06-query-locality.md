# Phase 6 — Query Performance & Locality

> **Status:** Historical
> **Primary ownership:** Backend
> **Cross-stack impact:** Yes
> **Current reference:** [Current documentation](../../../README.md)
> Metrics, limits, and conclusions below are historical snapshots. Current documentation takes precedence.

**Trạng thái:** Hoàn tất trong workspace ngày 2026-07-24. Dừng trước Phase 7 để chờ xác nhận.

> Tài liệu này thuộc kế hoạch nâng cấp tuần tự. [Phase 6 review](../reviews/phase-06-review.md) là review lịch sử của Sprint Dashboard/Realtime, không phải gate nâng cấp này.

## 1. Kết quả

- Luồng hoàn tất Order tải toàn bộ Product recipe/Ingredient bằng đúng một `product.findMany`, không còn `product.findUnique` trong vòng lặp Order item.
- Nhu cầu nguyên liệu được aggregate trong memory theo `ingredientId`; mỗi nguyên liệu dùng một conditional `updateMany` bên trong transaction.
- Query-budget test chứng minh 1 item và 25 item đều dùng đúng 1 recipe query; 25 item cùng dùng một nguyên liệu tạo đúng một stock update với `decrement: 25`.
- Không tạo Repository seam cho recipe read vì hiện chỉ có một Prisma adapter; một lớp pass-through sẽ giảm Locality mà không tạo Depth.
- Tạo Error Module chung với Interface `AppError`, các subclass theo HTTP status và `errorForStatus`.
- Migrate 110 plain-object throws trong service/upload sang operational Error classes; domain fulfillment dùng trực tiếp `BadRequestError`.
- Static architecture test ngăn plain-object error và `Object.assign(new Error(...))` quay lại.
- Dọn 20 lỗi ESLint cơ học, không thay đổi public HTTP/UI contract.

## 2. RED → GREEN

### Recipe query budget

Before:

```js
for (const item of orderItems) {
    const product = await tx.product.findUnique({
        where: { id: item.productId },
        include: { productIngredients: { include: { ingredient: true } } }
    });
}
```

RED:

```text
expected recipeQueries for 25 items: 1
received: 25
```

After:

```js
const productIds = [...new Set(orderItems.map(item => item.productId))];
const products = await tx.product.findMany({
    where: { id: { in: productIds } },
    include: { productIngredients: { include: { ingredient: true } } }
});
const productsById = new Map(products.map(product => [product.id, product]));
```

GREEN:

```text
1 item: 1 recipe query
25 items: 1 recipe query
25 shared requirements: 1 stock update, decrement 25
```

### Operational Error Module

RED 1:

```text
Cannot find module '../src/errors/AppError.js'
```

GREEN 1:

```text
AppError mapping: 6 tests passed
```

RED 2:

```text
errorArchitecture.test.js
addressService.js still matched /throw\s*\{/
```

GREEN 2:

```text
services/domain/upload: no plain-object throw
no Object.assign(new Error(...), { status })
```

Full suite đầu tiên sau migration cố ý phát hiện 23 regression test: các assertion cũ so sánh Error với plain object và hai Prisma test adapters chỉ có `product.findUnique`. Sau khi adapter chuyển sang bulk Interface và assertion kiểm tra field bằng `toMatchObject`, full suite xanh.

## 3. Architecture before/after

Before:

```text
Order intake implementation
  └─ for each item
       └─ Prisma product.findUnique + recipe include

Services
  └─ throw { status, message }
```

After:

```text
Order intake implementation
  ├─ one Prisma product.findMany + recipe include
  ├─ Map<ProductId, ProductRecipe>
  ├─ aggregate ingredient demand in memory
  └─ conditional ingredient updates in the existing transaction

Error Module Interface
  ├─ AppError
  ├─ status-specific subclasses
  └─ errorForStatus(status, message, code)
       └─ hides status/code/operational metadata construction
```

Error Module tạo Depth và Leverage vì 15 service/middleware files không còn tự định nghĩa representation của operational failure. Recipe query vẫn nằm trong Order intake Implementation để giữ Locality; chưa có lý do tạo Repository Adapter thứ hai.

## 4. Gate đã chạy

```text
Backend npm test
Test Files 35 passed (35)
Tests 121 passed (121)
Duration 5.80s

Backend npx eslint src tests
Exit code 0
0 errors, 0 warnings

Prisma npx prisma validate
The schema at prisma/schema.prisma is valid

Frontend npm test
Test Files 14 passed (14)
Tests 20 passed (20)
Duration 15.43s

Frontend npm run lint
Exit code 0
30 warning legacy; không có warning Phase 6

Frontend npm run build
2749 modules transformed
JS 1,943.04 kB (gzip 525.56 kB)
built in 1.30s
```

Build frontend lần đầu trong sandbox bị `spawn EPERM`/native binding; cùng command chạy ngoài sandbox được cấp quyền đã thành công. Không có source change để né sandbox.

## 5. Giới hạn xác minh

- Không có `DATABASE_URL_TEST`, nên không chạy integration/E2E trên PostgreSQL và không chạm database hiện tại.
- Query-budget hiện đo Prisma adapter calls qua public Order intake Interface, chưa dùng PostgreSQL query log thật.
- Gate bao phủ inventory deduction khi hoàn tất Order; chưa tuyên bố mọi endpoint trong hệ thống không có N+1.
- Migration Phase 2 và Phase 5 vẫn chưa apply.
- Browser E2E và bundle splitting thuộc Phase 10.
- Redis auth/session chưa triển khai; thuộc Phase 7.
