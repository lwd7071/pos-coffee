# Frontend architecture

> **Status:** Current
> **Ownership:** Frontend
> **Last verified:** 2026-08-02

## Stack

- React 19 + Vite 8.
- React Router cho route groups và guards.
- TanStack React Query cho server state.
- Zustand cho auth, POS cart, customer cart và socket state.
- Axios với credential cookie và single-flight refresh.
- Socket.IO client cho authenticated server-push.
- React Hook Form + Zod cho form; Testing Library/Vitest cho component tests.

## Route groups

### Public customer

- `/menu`
- `/cart`
- `/customer/login`
- `/customer/register`

### Authenticated customer

- `/checkout`
- `/order-success/:id`
- `/my-orders`
- `/my-orders/:id`
- `/my-addresses`

`/my-orders` chứa `ReviewModal`; không tạo route customer riêng cho Review. Order `COMPLETED` chưa review hiện nút đánh giá, Order đã review hiện badge read-only theo rating.

`CustomerProtectedRoute` giữ pathname/search và chuyển anonymous user đến `/customer/login`.

### STAFF và ADMIN

- `/login`
- `/pos/tables`
- `/pos/order/:tableId`
- `/orders`
- `/orders/:id`

Token route đặc biệt `/pos/order/counter` sử dụng cùng route parameter. `counter` chỉ là cart key frontend; create Order luôn gửi `tableId:null`.

### ADMIN-only

- Dashboard, Products, Categories, Coupons, Users.
- Payment Accounts, Tables, Ingredients, Stock và Cash ledger.
- `/reviews`: Review Management gồm báo cáo nhanh và list/filter/pagination trên cùng một trang.
- Product form dùng hai route riêng: `/products/new` và `/products/edit/:id`.
- Stock UI dùng `/stock/import` và `/stock/adjustment`; cả hai hiện nằm dưới ADMIN-only guard.

`IndexRedirect` đưa ADMIN tới `/dashboard`, STAFF tới `/pos/tables`, còn USER/anonymous tới `/menu`.

Backend hiện vẫn cho STAFF gọi `GET/POST /stock/imports` và `GET /stock/adjustments`, trong khi frontend không expose các trang Stock cho STAFF. Đây là chênh lệch UI/API hiện hành, chưa phải quyết định policy cuối cùng.

## State và data flow

### Auth

- `authStore` persist user, access token và authenticated state trong localStorage bằng Zustand key `pos-auth-storage`.
- Refresh token không đi vào JavaScript storage; browser chỉ gửi opaque refresh cookie `HttpOnly`.
- Axios 401 refresh một lần rồi retry; redirect phân biệt customer và staff/admin routes.

### Socket

- `socketStore` giữ socket instance, `isConnected` và `connectionError`.
- Client kết nối bằng `io(socketUrl, { auth: { token } })`; token ở đây là access JWT hiện tại.
- `connect_error` lưu code/message để UI có thể phân biệt lỗi handshake; logout/layout cleanup gọi disconnect.

### React Query

- API modules chỉ thực hiện HTTP contract.
- Hooks quản lý query keys, loading/error, cache invalidation và mutations.
- Response data được đọc từ contract `success/message/data/errors/meta`.

Review query keys:

- `['customer-orders', activeTab]`: danh sách My Orders; mutation Review invalidate prefix `['customer-orders']`.
- `['customer-order', id]`: chi tiết customer Order; mutation Review invalidate prefix `['customer-order']`.
- `['admin-reviews', filters]`: list Review ADMIN.
- `['admin-review-analytics', filters]`: query thống kê thường theo `startDate/endDate`, không gọi Groq.

`ReviewModal` đóng ngay khi gặp `409`, hiển thị toast “Đơn hàng này đã được đánh giá trước đó” và vẫn invalidate hai customer Order cache prefixes. Admin report UI tự đổi lựa chọn ngày/tháng thành date-only bounds; API không nhận `period`. Nút "Xem báo cáo" chỉ refetch thống kê. Nút "Tạo báo cáo AI" dùng mutation riêng, gửi `generateReport=true` ở mỗi lần bấm và hiển thị `aiReport/aiReportError/aiReportMeta`; vì là mutation nên không tái sử dụng cache của lần tạo trước.
### POS cart

- `cartStore.carts` tách draft theo table ID hoặc key `counter`.
- Counter draft persist qua reload và không ảnh hưởng cart bàn.
- `clearCart('counter')` chỉ xóa counter draft.

### Customer cart

- Persist key `customer-cart-storage`, version hiện hành hỗ trợ `CASH/BANKING/MOMO/VNPAY`.
- Snapshot cũ được migrate; method không hợp lệ fallback CASH.
- Coupon/discount stale không được coi là dữ liệu tin cậy; backend tính lại khi submit.

## Customer journey

```text
Menu → Cart → Login/Register → Checkout
     → DELIVERY hoặc TAKEAWAY
     → CASH hoặc QR account active
     → Order Success → My Orders → Review Modal hoặc Order Detail
```

- Checkout hiển thị `CASH` và chỉ render `BANKING/MOMO/VNPAY` khi có active PaymentAccount đúng type.
- Payload QR chứa cả `paymentMethod` và `paymentAccountId`.
- Success/detail dùng `payments[].paymentAccount` đã ghim; không fetch active account để thay thế.
- Payment lịch sử thiếu account hiển thị thông báo trung lập.

## Staff POS

### Đơn có bàn

- Chọn table từ `/pos/tables`.
- Cart key và API `tableId` là ID bàn thật.

### Mang đi tại quầy

- Nút “Tạo đơn mang đi tại quầy” mở `/pos/order/counter`.
- UI hiển thị “Đơn không gán bàn”.
- API nhận `orderType:IN_STORE`, `tableId:null`; không gửi fulfillment/address.
- Không gọi mutation đổi trạng thái bàn.

### Payment modal

- CASH tạo Order hoàn tất và chỉ xóa cart sau POST thành công.
- BANKING/MOMO/VNPAY dùng chung `TransferPaymentStep` với account đã chọn.
- QR cart chỉ được xóa sau manual confirmation thành công.
- Request fail hoặc đóng modal trước khi thành công phải giữ cart.

## Static QR presentation

Metadata payment method nằm trong domain helper dùng chung:

- BANKING: “Ngân hàng”, “Số tài khoản”, “Chủ tài khoản”.
- MOMO/VNPAY: “Ví điện tử”, “Số điện thoại”, “Chủ ví”.
- CASH: “Tiền mặt”, không có QR.

Không có redirect, popup gateway, callback, SDK hoặc webhook UI.

## Realtime

- Socket connection gửi access JWT trong handshake auth.
- USER nhận Order event của chính mình; STAFF/ADMIN nhận staff-room events.
- Customer Layout invalidates Order queries và hiển thị toast khi trạng thái thay đổi.
- Socket source là server-push; business mutations vẫn đi qua HTTP API.

## Build và quality

```powershell
npm test
npm run lint
npm run build
npm run test:bundle
```

Route components được lazy-load và bundle script kiểm tra entry budget. Gate ngày 2026-07-29:

- 38 test files, 65 tests passed.
- Lint exit `0`, còn 6 Fast Refresh warnings.
- Production build chuyển đổi 2.753 modules trong 2,88 giây.

Browser E2E/staging không được xác minh trong lượt đồng bộ tài liệu này.

## Lịch sử

Roadmap, Sprint 11/12 và Phase 10 đã chuyển tới [Frontend history](../history/frontend/). Các mô tả MoMo AIO/QuickPay/IPN trong lịch sử là superseded và không phản ánh runtime hiện hành.
