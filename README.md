# POS & Store Management

## 🚀 Live Demo

- Frontend: https://pos-coffee-six.vercel.app
- Backend API: https://pos-coffee-uznl.onrender.com

Monorepo gồm REST API Node.js/Express/Prisma và ứng dụng React/Vite cho ba nhóm người dùng: `ADMIN`, `STAFF` và `USER`.

## Tính năng

- Quản lý sản phẩm, danh mục, bàn, nhân viên, coupon, kho và sổ quỹ.
- POS phục vụ tại bàn và đơn mang đi tại quầy.
- Customer menu, giỏ hàng, `DELIVERY`/`TAKEAWAY`, địa chỉ và lịch sử đơn.
- Thanh toán `CASH` hoặc QR tĩnh `BANKING`/`MOMO`/`VNPAY`; nhân viên xác nhận thủ công — không tích hợp payment gateway.
- JWT access token, refresh session (HttpOnly cookie), RBAC và Socket.IO server-push theo room.
- Storage adapter: Local filesystem và Supabase (chọn qua `STORAGE_PROVIDER`).

## Tech stack

| Layer | Công nghệ |
|---|---|
| Backend runtime | Node.js, Express |
| ORM / DB | Prisma, PostgreSQL |
| Auth session | Memory adapter (mặc định) hoặc Redis adapter |
| Realtime | Socket.IO |
| Frontend | React 19, Vite 8 |
| Server state | TanStack React Query |
| Client state | Zustand |
| HTTP client | Axios |
| Form / Validation | React Hook Form, Zod |

## Cấu trúc

```text
pos-backend/    Express, Prisma, PostgreSQL, Socket.IO
pos-frontend/   React, Vite, React Query, Zustand
docs/           Tài liệu common, backend, frontend và lịch sử triển khai
```

## Bắt đầu nhanh

Sao chép `.env.example` thành `.env` trong từng package và điền biến môi trường. Không commit credential.

```powershell
cd pos-backend
npm install
npm run dev
```

```powershell
cd pos-frontend
npm install
npm run dev
```

## Kiểm thử

**Backend unit:**

```powershell
cd pos-backend
npm run test:unit
```

**Backend integration** — yêu cầu `DATABASE_URL_TEST` trỏ đến PostgreSQL test cô lập:

```powershell
npm run test:integration
```

**Frontend:**

```powershell
cd pos-frontend
npm test
npm run lint
npm run build
```

## Tài liệu

- [System Overview](./docs/common/system-overview.md) — trạng thái, domain và kiến trúc tổng thể
- [Bản đồ tài liệu](./docs/README.md)
- [API backend](./docs/backend/api.md)
- [Kiến trúc frontend](./docs/frontend/architecture.md)
- [Quy tắc nghiệp vụ](./docs/common/business-rules.md)

> `schema.postgresql.sql` là snapshot dựng lại database rỗng và chứa lệnh `DROP ... CASCADE`; không dùng file này để nâng cấp database đang có dữ liệu. Database hiện hữu phải được quản lý bằng Prisma migrations.
