# Phase 1 — Sửa lỗi runtime Customer Frontend

> **Status:** Historical
> **Primary ownership:** Backend
> **Cross-stack impact:** Yes
> **Current reference:** [Current documentation](../../../README.md)
> Metrics, limits, and conclusions below are historical snapshots. Current documentation takes precedence.

Trạng thái: **hoàn tất trong workspace, chờ người dùng xác nhận**.

Ngày xác minh: 2026-07-23 (Asia/Saigon).

## Before → After

| Trước Phase 1 | Sau Phase 1 |
| --- | --- |
| Login/register gọi action Zustand không tồn tại `setAuth`. | Cả hai gọi đúng interface `login({ user, token })`. |
| Customer routes dùng guard chung và chuyển anonymous tới `/login`. | `CustomerProtectedRoute` chuyển tới `/customer/login` và giữ đầy đủ path/query trong `redirect`. |
| Mọi response 401 đều logout và chuyển tới staff/admin login. | Policy phân biệt customer/staff; lỗi từ login/register không gây redirect lặp hoặc xóa session đang có. |
| Ba màn hình gọi method plural không tồn tại và xử lý response như array. | Caller dùng `getActivePaymentAccount('BANKING')`, nhận một object hoặc `null`; checkout bỏ request không sử dụng. |
| Customer files có nhiều unused import/state và dependency warning. | Không còn lint warning trong customer files. |

## RED → GREEN đã chạy

1. Customer login: RED không tới `/checkout`; GREEN sau khi dùng đúng Zustand login interface.
2. Customer register: RED không auto-login/không tới `/menu`; GREEN sau khi dùng đúng interface.
3. Customer guard: RED vì `CustomerProtectedRoute` chưa tồn tại; GREEN với redirect được encode và giữ query.
4. 401 policy: RED vì login failure tạo redirect lặp; GREEN khi auth requests trả policy `null`.
5. PaymentAccount success screen: RED vì không render singular account; GREEN với request `type=BANKING`.
6. PaymentAccount null: RED ở hook vì trả response wrapper thay vì `null`; GREEN sau normalization.

## Gate đã xác minh

- Frontend: **11 test files, 17 tests passed**.
- Frontend lint: exit code 0; **không còn warning trong customer files**.
- Các khu vực legacy khác còn 30 lint warnings và được giữ ngoài phạm vi Phase 1.
- Frontend production build: **2748 modules**, exit code 0, **7.01s**.
- JS chunk: **1,942.70 kB** (gzip **525.52 kB**); cảnh báo chunk lớn còn lại cho Phase 10.
- Backend regression unit/mock: **11 files, 64 tests passed**.
- Không chạy integration/E2E vì chưa có database test cô lập đang hoạt động.

## Quyết định kiến trúc

Redirect auth được tập trung trong module `unauthorizedRedirect`: một interface
nhỏ che policy customer/staff/auth-request. Customer guard và Axios interceptor
cùng dùng module này, tăng locality và leverage mà không tạo adapter giả định.

PaymentAccount giữ nguyên interface singular hiện có; không thêm method plural
pass-through.

## Technical debt còn lại

- Chưa có browser E2E cho auth → checkout.
- Customer guard hiện bảo vệ trạng thái đăng nhập; authorization matrix theo role
  được xử lý đầy đủ ở Phase 4.
- Bundle chưa code-split.
- `npm install` báo 3 moderate dependency vulnerabilities; chưa chạy
  `npm audit fix --force` vì có thể tạo breaking changes ngoài phạm vi phase.
