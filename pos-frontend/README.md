# POS Frontend

React/Vite client cho Customer, Staff POS và Admin.

## Setup

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

Biến môi trường public phải dùng prefix Vite theo `.env.example`. Không đặt secret hoặc service-role key trong frontend.

## Scripts

```powershell
npm run dev
npm test
npm run lint
npm run build
npm run preview
npm run test:bundle
```

## Route groups

- Public customer: `/menu`, `/cart`, `/customer/login`, `/customer/register`.
- Protected customer: `/checkout`, `/my-orders`, `/my-addresses`.
- STAFF/ADMIN: `/pos/tables`, `/pos/order/:tableId`, `/orders`.
- ADMIN: dashboard, catalog, user, table, payment account, stock và cash management.

Counter order sử dụng `/pos/order/counter`; `counter` chỉ là cart key, API nhận `tableId:null`.

## Tài liệu

- [Frontend architecture](../docs/frontend/architecture.md)
- [API backend](../docs/backend/api.md)
- [Business rules](../docs/common/business-rules.md)
- [Frontend roadmap lịch sử](../docs/history/frontend/roadmap.md)
- [Sprint 11](../docs/history/frontend/sprint-11.md)
- [Sprint 12](../docs/history/frontend/sprint-12.md)
- [Phase 10 Frontend Quality](../docs/history/frontend/phase-10-frontend-quality.md)
