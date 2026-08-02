# SPRINT 11 PLAN — QUẢN LÝ TÀI KHOẢN NHẬN TIỀN (FE) & QUẢN LÝ BÀN ĂN (FULL CRUD) [ĐÃ HOÀN THÀNH 100%]

> **Status:** Historical
> **Primary ownership:** Frontend
> **Cross-stack impact:** Yes
> **Current reference:** [Current documentation](../../README.md)
> Metrics, limits, and conclusions below are historical snapshots. Current documentation takes precedence.

Tài liệu này ghi nhận toàn bộ kết quả triển khai thực tế của Sprint 11 qua 3 Phase.

---

## 1. Kết quả Khảo sát & Thực thi Mã nguồn (Current Codebase Audit & Execution)

### 1.1. Tính năng 1: Quản lý Tài khoản Nhận tiền & Mã QR Tĩnh (`PaymentAccount`) — [ĐÃ HOÀN THÀNH]
- **Backend**:
  - Model Prisma: `pos-backend/prisma/schema.prisma#L207` (historical path; artifact no longer exists) (`id`, `type` [`CASH`/`MOMO`/`BANKING`], `accountName`, `accountNumber`, `bankName`, `qrImageUrl`, `isActive`, `createdAt`, `updatedAt`).
  - RESTful APIs (`/api/v1/payment-accounts`):
    - `GET /active?type=MOMO|BANKING`: Public / Authenticated cho POS checkout lấy tài khoản active.
    - `GET /`: ADMIN-only lấy toàn bộ danh sách tài khoản.
    - `POST /`: ADMIN-only tạo mới tài khoản kèm upload ảnh QR qua `FormData` (`image`).
    - `PUT /:id`: ADMIN-only cập nhật thông tin & thay ảnh QR tĩnh.
    - `DELETE /:id`: ADMIN-only xóa tài khoản & dọn ảnh trên Supabase Storage.
- **Frontend**:
  - API Layer: [paymentAccountApi.js](../../../pos-frontend/src/api/paymentAccountApi.js) & Hook Layer: [usePaymentAccounts.js](../../../pos-frontend/src/hooks/usePaymentAccounts.js).
  - Admin Page: [PaymentAccountList.jsx](../../../pos-frontend/src/pages/payment-accounts/PaymentAccountList.jsx).
  - Integrations: [TransferPaymentStep.jsx](../../../pos-frontend/src/components/common/TransferPaymentStep.jsx) & [PaymentModal.jsx](../../../pos-frontend/src/components/common/PaymentModal.jsx).
  - Route: `pos-frontend/src/routes/index.jsx#L132` (historical path; artifact no longer exists) (`/payment-accounts`).
  - Sidebar Menu: `pos-frontend/src/routes/menuConfig.js#L10` (historical path; artifact no longer exists) (Đã bổ sung nút menu `"Tài khoản nhận tiền"`).

---

### 1.2. Tính năng 2: Quản lý Bàn ăn (`Table` CRUD & RESERVED) — [ĐÃ HOÀN THÀNH]
- **Backend (Phase 1)**:
  - Model Prisma: `pos-backend/prisma/schema.prisma#L72` (historical path; artifact no longer exists) (`id`, `tableName`, `zone`, `capacity`, `status` [`AVAILABLE`/`OCCUPIED`/`RESERVED`]).
  - RESTful APIs (`/api/v1/tables`): [tableRoutes.js](../../../pos-backend/src/routes/tableRoutes.js)
    - `GET /`: ADMIN & STAFF (Lấy danh sách bàn).
    - `POST /`: ADMIN-only (Tạo bàn mới, validate `zone`, `capacity`, chặn trùng tên case-insensitive).
    - `PUT /:id`: ADMIN-only (Cập nhật bàn, chặn trùng tên trừ chính nó).
    - `PATCH /:id/status`: ADMIN & STAFF (Đổi trạng thái bàn AVAILABLE/OCCUPIED/RESERVED).
    - `DELETE /:id`: ADMIN-only (Chặn xóa nếu bàn `OCCUPIED`, `RESERVED`, hoặc có đơn active `PENDING`/`PROCESSING`).
  - Auto-transition: `pos-backend/src/services/orderService.js#L232` (historical path; artifact no longer exists) tự động chuyển trạng thái bàn sang `OCCUPIED` khi tạo đơn thành công gán với bàn.
- **Frontend (Phase 2)**:
  - API Layer: [tableApi.js](../../../pos-frontend/src/api/tableApi.js) & Hook Layer: [useTables.js](../../../pos-frontend/src/hooks/useTables.js).
  - Admin Page CRUD: [TableList.jsx](../../../pos-frontend/src/pages/tables/TableList.jsx) (`/tables`).
  - Status Badge: [StatusBadge.jsx](../../../pos-frontend/src/components/common/StatusBadge.jsx) (`RESERVED`: nền xanh dương `bg-blue-100 text-blue-800 border-blue-200`).
  - POS Table Grid: [TableGrid.jsx](../../../pos-frontend/src/pages/pos/TableGrid.jsx) (Hiển thị thẻ bàn `RESERVED` kèm nút "Nhận bàn" / "Hủy đặt").
  - Sidebar Menu: `pos-frontend/src/routes/menuConfig.js#L5` (historical path; artifact no longer exists) (Đã bổ sung nút menu `"Quản lý bàn"`).

---

## 2. Kết quả Kiểm thử (Phase 3 Verification Results)

- **Test Suite Vitest**: [pos-backend/tests/sprint11.e2e.test.js](../../../pos-backend/tests/sprint11.e2e.test.js)
  1. `createTable` thành công với `zone` & `capacity`.
  2. Chặn trùng tên bàn khi tạo (409 Conflict).
  3. Chặn trùng tên bàn khi update loại trừ chính nó (409 Conflict).
  4. Luồng chuyển trạng thái bàn `AVAILABLE` $\rightarrow$ `RESERVED` $\rightarrow$ `OCCUPIED` $\rightarrow$ `AVAILABLE`.
  5. Chặn xóa bàn `RESERVED` với message tiếng Việt chính xác.
  6. Chặn xóa bàn `OCCUPIED` / bàn có đơn active.
  7. Xóa bàn trống `AVAILABLE` thành công.
  8. Auto-transition: Tạo đơn hàng gán bàn `RESERVED` tự động chuyển bàn sang `OCCUPIED` trong DB.
  9. Phân quyền: STAFF chuyển `RESERVED` thành công, bị chặn 403 khi thao tác biến đổi khác.

- **Kết quả `npm test` Toàn bộ Backend**:
  ```text
  Test Files  11 passed (11)
       Tests  81 passed (81)
    Duration  27.56s
  ```

- **Kết quả `npm run build` Frontend**:
  ```text
  ✓ 2731 modules transformed.
  ✓ built in 1.61s
  ```

---

## 3. Các Sửa Lỗi Sau Audit (Post-Diagnose Fixes)

1. **Fix Race Condition Tạo Order trên Bàn (`orderService.js`) — [CRITICAL]**:
   - File sửa: `pos-backend/src/services/orderService.js#L229-L245` (historical path; artifact no longer exists) & `pos-backend/tests/orderService.test.js#L9-L13` (historical path; artifact no longer exists).
   - Chi tiết: Thay `tx.table.update` bằng Atomic Conditional Update `tx.table.updateMany({ where: { id: tableId, status: { in: ['AVAILABLE', 'RESERVED'] } }, data: { status: 'OCCUPIED' } })`. Thêm test case 10 (`Promise.all` 2 đơn hàng đồng thời) trong `pos-backend/tests/sprint11.e2e.test.js#L317-L365` (historical path; artifact no longer exists).

2. **Bổ sung HTTP Authorization Coverage cho Role STAFF — [MEDIUM]**:
   - File sửa: `pos-backend/tests/sprint11.e2e.test.js#L233-L315` (historical path; artifact no longer exists).
   - Chi tiết: Mở rộng test case 9 kiểm thử HTTP 2 chiều cho STAFF (expect 200 cho `PATCH /tables/:id/status`, expect 403 Forbidden khi STAFF gọi `POST/PUT/DELETE /tables` và `POST/PUT/DELETE /payment-accounts`).

3. **Fix Disabled State Chống Double-click UI — [LOW]**:
   - File sửa: `pos-frontend/src/pages/pos/TableGrid.jsx#L155-L170` (historical path; artifact no longer exists).
   - Chi tiết: Thêm thuộc tính `disabled={updateStatusMutation.isPending}` và class `disabled:opacity-50 disabled:cursor-not-allowed` cho các nút đổi trạng thái bàn ("Nhận bàn", "Hủy đặt").
