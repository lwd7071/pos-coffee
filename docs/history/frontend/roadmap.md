# KẾ HOẠCH TRIỂN KHAI FRONTEND — POS SYSTEM

> **Status:** Historical
> **Primary ownership:** Frontend
> **Cross-stack impact:** Yes
> **Current reference:** [Current documentation](../../README.md)
> Metrics, limits, and conclusions below are historical snapshots. Current documentation takes precedence.

## RUNTIME PAYMENT CONTRACT (2026-07-26)

Current runtime supports only `CASH` and `BANKING`. `BANKING` uses a static bank QR and manual STAFF/ADMIN confirmation; there is no gateway, redirect, webhook/IPN. Every MoMo/VNPay/AIO/QuickPay description below is a superseded historical record, not a current capability. The DB enum keeps legacy values for historical reads and may only be changed by a separate migration.

> Tài liệu này viết cho AI coding agent thực thi. MỌI bước phải làm ĐÚNG THỨ TỰ, không được nhảy cóc, không được tự ý đổi tên file/biến khác với quy định dưới đây. Nếu thiếu thông tin gì (ví dụ base URL API), DỪNG LẠI và hỏi lại, không tự đoán.

---

## 0. THÔNG TIN NỀN TẢNG (đọc trước khi làm bất cứ gì)

### 0.1. Bối cảnh dự án
- Đây là frontend cho hệ thống POS quán cà phê, backend đã hoàn thiện (Node.js + Express + Prisma + PostgreSQL).
- Backend base URL: `http://localhost:3000/api/v1` (dev). Khi deploy sẽ đổi qua biến môi trường `VITE_API_BASE_URL`.
- Auth Phase 7: Access JWT ngắn hạn nằm trong authStore; refresh session opaque nằm trong HttpOnly/SameSite cookie và được Redis quản lý TTL/rotation/revocation. Khi gặp 401, axios dùng một refresh promise chung, cập nhật access token rồi retry request đúng một lần.
- 3 role: `ADMIN`, `STAFF`, `USER`. Role nằm trong JWT payload và trong response của `/auth/me`.

### 0.2. Tech stack CỐ ĐỊNH — không tự ý đổi
| Hạng mục | Chọn | Không được dùng |
|---|---|---|
| Build tool | Vite | Create React App, Next.js |
| Framework | React 18 (JavaScript, KHÔNG dùng TypeScript) | Vue, Svelte |
| Styling | TailwindCSS + shadcn/ui | CSS Modules, styled-components, MUI |
| State client | Zustand | Redux, Context API cho global state |
| State server/cache | TanStack Query (react-query) v5 | SWR |
| Form | React Hook Form + Zod | Formik |
| HTTP | Axios | fetch thuần |
| Router | React Router v6 | — |
| Realtime | socket.io-client | — |
| Chart | Recharts | Chart.js, D3 |
| Icon | lucide-react | react-icons |

### 0.3. Bảng màu CỐ ĐỊNH (coffee shop chill) — copy y nguyên vào `tailwind.config.js`
```js
colors: {
  cream: '#F5EFE6',        // nền chính (bg-cream)
  'cream-card': '#FBF8F3', // nền card/panel
  'cream-border': '#E3D9C6', // border mặc định
  coffee: '#6F4E37',       // text đậm, sidebar, nút chính
  'coffee-light': '#8A7B68', // text phụ/muted
  sage: '#8FA688',         // success / AVAILABLE / COMPLETED
  'sage-dark': '#1E3319',  // text trên nền sage
  terracotta: '#C97B4A',   // accent / CTA / giá tiền
  amber: '#D98E73',        // warning / OCCUPIED / PENDING
  'amber-dark': '#4A2010', // text trên nền amber
  rust: '#B85C4A',         // danger / CANCELLED
},
fontFamily: {
  sans: ['Inter', 'Be Vietnam Pro', 'sans-serif'],
}
```
Quy tắc dùng màu:
- Nền trang: `bg-cream`. Nền card: `bg-cream-card` + `border border-cream-border`.
- Trạng thái AVAILABLE/COMPLETED/success → `bg-sage text-sage-dark`
- Trạng thái OCCUPIED/PENDING/PROCESSING → `bg-amber text-amber-dark`
- Trạng thái CANCELLED/error → `bg-rust text-white`
- Nút hành động chính (Thanh toán, Lưu, Tạo mới) → `bg-coffee text-cream`
- Giá tiền, số liệu nổi bật → `text-terracotta font-medium`

### 0.4. Cấu trúc thư mục CỐ ĐỊNH
```
pos-frontend/
├── src/
│   ├── api/
│   │   ├── axiosClient.js
│   │   ├── authApi.js
│   │   ├── productApi.js
│   │   ├── categoryApi.js
│   │   ├── orderApi.js
│   │   ├── tableApi.js
│   │   ├── couponApi.js
│   │   ├── userApi.js
│   │   ├── ingredientApi.js
│   │   ├── stockApi.js
│   │   ├── cashApi.js
│   │   ├── paymentApi.js
│   │   └── dashboardApi.js
│   ├── stores/
│   │   ├── authStore.js
│   │   ├── cartStore.js
│   │   └── socketStore.js
│   ├── hooks/
│   │   ├── useProducts.js
│   │   ├── useOrders.js
│   │   ├── useTables.js
│   │   └── ... (1 file hook cho mỗi module, đặt tên use{TenModule}.js)
│   ├── components/
│   │   ├── ui/            (các file do shadcn CLI tự sinh ra, KHÔNG sửa tay)
│   │   ├── layout/
│   │   │   ├── Sidebar.jsx
│   │   │   ├── Header.jsx
│   │   │   └── AppLayout.jsx
│   │   └── common/
│   │       ├── DataTable.jsx
│   │       ├── ConfirmDialog.jsx
│   │       ├── StatusBadge.jsx
│   │       └── PrintReceipt.jsx
│   ├── pages/
│   │   ├── auth/Login.jsx
│   │   ├── dashboard/Overview.jsx
│   │   ├── pos/TableGrid.jsx
│   │   ├── pos/POSScreen.jsx
│   │   ├── orders/OrderList.jsx
│   │   ├── orders/OrderDetail.jsx
│   │   ├── products/ProductList.jsx
│   │   ├── products/ProductForm.jsx
│   │   ├── categories/CategoryList.jsx
│   │   ├── users/UserList.jsx
│   │   ├── coupons/CouponList.jsx
│   │   ├── ingredients/IngredientList.jsx
│   │   ├── stock/StockImport.jsx
│   │   ├── stock/StockAdjustment.jsx
│   │   └── cash/CashTransactionList.jsx
│   ├── routes/
│   │   ├── index.jsx
│   │   └── guards.jsx
│   ├── App.jsx
│   └── main.jsx
├── .env
├── .env.example
├── tailwind.config.js
└── package.json
```
QUY TẮC ĐẶT TÊN: PascalCase cho component file (`ProductList.jsx`), camelCase cho file logic (`axiosClient.js`, `useProducts.js`). Không viết hoa toàn bộ, không dùng dấu gạch ngang trong tên file JS/JSX.

---

## SPRINT 1 — NỀN TẢNG (làm xong mới qua Sprint 2, không làm song song)

### Bước 1.1 — Khởi tạo project
```bash
npm create vite@latest pos-frontend -- --template react
cd pos-frontend
npm install
```
Kiểm tra: chạy `npm run dev` phải mở được trang mặc định của Vite ở `localhost:5173`. Nếu lỗi → dừng, báo lỗi, không đi tiếp.

### Bước 1.2 — Cài Tailwind + shadcn/ui
```bash
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
npx shadcn@latest init
```
Khi CLI shadcn hỏi:
- Style: `New York`
- Base color: `Neutral`
- CSS variables: `Yes`

Sau đó sửa `tailwind.config.js`, thêm đúng khối `colors` và `fontFamily` ở mục 0.3 vào trong `theme.extend`.

Cài sẵn các component shadcn sẽ dùng ngay từ Sprint 1-2:
```bash
npx shadcn@latest add button input dialog table badge card dropdown-menu toast form select
```

### Bước 1.3 — Cài các package còn lại
```bash
npm install zustand @tanstack/react-query axios react-router-dom
npm install react-hook-form zod @hookform/resolvers
npm install socket.io-client recharts lucide-react
```

### Bước 1.4 — Biến môi trường
Tạo file `.env`:
```
VITE_API_BASE_URL=http://localhost:3000/api/v1
VITE_SOCKET_URL=http://localhost:3000
```
Tạo thêm `.env.example` với nội dung giống hệt (để commit lên git, `.env` thì KHÔNG commit — thêm vào `.gitignore`).

### Bước 1.5 — `src/api/axiosClient.js`
Yêu cầu bắt buộc phải có:
1. `baseURL` lấy từ `import.meta.env.VITE_API_BASE_URL`
2. Request interceptor: đọc token từ `authStore` (không đọc trực tiếp localStorage ở đây), gắn `Authorization: Bearer <accessToken>` nếu có. [ĐÃ CẬP NHẬT theo BUSINESS_LOGIC.md ngày 2026-07-21]
3. Response interceptor: xử lý lỗi 401 tự động refresh:
   - Nếu lỗi 401 và chưa từng thử lại request đó: gọi cookie-authenticated `POST /auth/refresh` với body rỗng. Nếu nhận `accessToken` mới -> cập nhật store, gắn token mới và retry request cũ.
   - Nếu lấy token mới thất bại hoặc bị lỗi 401 tiếp: gọi `authStore.getState().logout()` rồi `window.location.href = '/login'`. [ĐÃ CẬP NHẬT theo BUSINESS_LOGIC.md ngày 2026-07-21]
4. Export default instance đã cấu hình.

### Bước 1.6 — `src/stores/authStore.js` (dùng zustand + persist middleware)
State hiện có: `user` (object hoặc null), `token` (access JWT hoặc null), `isAuthenticated`. Refresh token không thuộc JavaScript state/localStorage; browser giữ HttpOnly cookie.
Actions hiện có: `login({ user, token })`, `setToken(token)`, `logout()`. Logout UI gọi backend revoke trước rồi mới xóa local state.
Dùng middleware `persist` của zustand, lưu vào `localStorage` với key `pos-auth-storage`.

### Bước 1.7 — Trang Login (`src/pages/auth/Login.jsx`)
- Form: `email`, `password`. Validate bằng Zod: email đúng định dạng, password không rỗng.
- Submit → gọi `POST /auth/login` qua `authApi.js` → nhận `{ user, accessToken }` → gọi `authStore.login()` → điều hướng:
  - Nếu `user.role === 'ADMIN'` → `/dashboard`
  - Nếu `user.role === 'STAFF'` → `/pos/tables`
  - Role `USER` không đăng nhập được ở đây (trang này chỉ dành cho admin/staff) → hiện lỗi "Tài khoản không có quyền truy cập".
- Style: nền `bg-cream`, card login ở giữa màn hình `bg-cream-card border border-cream-border rounded-xl`, nút submit `bg-coffee text-cream`.

### Bước 1.8 — Route Guard (`src/routes/guards.jsx`)
Viết 2 component:
- `<ProtectedRoute>`: nếu `!isAuthenticated` → `<Navigate to="/login" />`, ngược lại render `<Outlet />`.
- `<RoleGuard allowedRoles={['ADMIN']}>`: nếu user hiện tại không có role nằm trong `allowedRoles` → `<Navigate to="/403" />` (hoặc về trang phù hợp với role của họ), ngược lại render `<Outlet />`.

### Bước 1.9 — Layout chính (`src/components/layout/AppLayout.jsx`)
- `Sidebar` bên trái: menu render theo role, đọc từ 1 object cấu hình đặt trong `src/routes/menuConfig.js` dạng:
```js
export const MENU_CONFIG = {
  ADMIN: [
    { label: 'Tổng quan', path: '/dashboard', icon: 'LayoutDashboard' },
    { label: 'Đơn hàng', path: '/orders', icon: 'ShoppingCart' },
    { label: 'Sản phẩm', path: '/products', icon: 'Package' },
    // ... liệt kê đủ theo bảng phân quyền ở mục 0.1
  ],
  STAFF: [
    { label: 'Bán hàng', path: '/pos/tables', icon: 'Coffee' },
    { label: 'Đơn hàng', path: '/orders', icon: 'ShoppingCart' },
  ],
};
```
- `Header` trên cùng: hiện tên user đang đăng nhập, nút đăng xuất.
- Nền toàn layout `bg-cream`, sidebar `bg-cream-card border-r border-cream-border`.

### Bước 1.10 — `src/routes/index.jsx`
Khai báo route tree bằng `createBrowserRouter`. Route `/login` KHÔNG bọc `ProtectedRoute`. Mọi route khác đều nằm trong `<ProtectedRoute>`, và route riêng cho ADMIN thì bọc thêm `<RoleGuard allowedRoles={['ADMIN']}>`.

### ✅ Checklist hoàn thành Sprint 1 (tự kiểm tra trước khi báo xong)
- [x] `npm run dev` chạy không lỗi console
- [x] Đăng nhập được với tài khoản ADMIN có sẵn trong DB, vào đúng `/dashboard`
- [x] Đăng nhập với tài khoản STAFF vào đúng `/pos/tables`
- [x] Gọi API với token sai/hết hạn → tự động về `/login`
- [x] Sidebar hiện đúng menu theo role
- [x] Giao diện dùng đúng bảng màu ở mục 0.3, KHÔNG còn màu mặc định của shadcn (xanh dương/đen trắng)

---

## SPRINT 2 — POS BÁN HÀNG TẠI QUẦY

### Bước 2.1 — `src/stores/cartStore.js`
- State: `tableId`, `items` (mảng `{ productId, name, price, quantity, notes }`), `couponCode`, `discountAmount`.
- Actions: `addItem(product)` (nếu đã có productId thì +1 quantity), `removeItem(productId)`, `updateQuantity(productId, qty)`, `applyCoupon({ code, discountAmount })`, `clearCart()`, `setTable(tableId)`.
- Dùng middleware `persist`, key động theo bàn: `pos-cart-storage`. Lưu ý: khi đổi sang bàn khác phải load đúng giỏ hàng của bàn đó — lưu dữ liệu dạng object `{ [tableId]: { items, couponCode } }` chứ không lưu 1 giỏ hàng chung.

### Bước 2.2 — `src/pages/pos/TableGrid.jsx`
- Gọi `GET /tables` qua react-query hook `useTables()`.
- Render dạng grid card, mỗi card 1 bàn: `bg-sage` nếu AVAILABLE, `bg-amber` nếu OCCUPIED.
- Click vào bàn → điều hướng `/pos/order/:tableId`.
- Lắng nghe socket event `table:statusUpdated` → gọi `queryClient.invalidateQueries(['tables'])`.

### Bước 2.3 — `src/pages/pos/POSScreen.jsx`
Bố cục 2 cột giống mockup đã duyệt trước đó:
- Cột trái (chiếm ~60%): tabs danh mục (gọi `GET /categories`) + grid sản phẩm (gọi `GET /products?categoryId=`). Click sản phẩm → `cartStore.addItem()`.
- Cột phải (~40%): danh sách items trong giỏ, mỗi dòng có nút +/- số lượng và nút xóa. Ô input mã coupon → khi blur hoặc nhấn Enter, gọi `POST /coupons/validate`, hiện loading spinner trong lúc chờ, hiện lỗi rõ ràng nếu coupon không hợp lệ. Cuối cùng là tổng tiền và nút "Thanh toán".
- Ảnh sản phẩm: nếu `product.imageUrl` là null → hiện ô nền `bg-cream-border` với chữ viết tắt tên sản phẩm ở giữa, KHÔNG dùng ảnh placeholder từ internet.

### Bước 2.4 — Modal thanh toán (`src/components/common/PaymentModal.jsx`)
- 3 lựa chọn thanh toán cho đơn tại quầy:
  - Chọn `CASH` (Tiền mặt): gọi `POST /orders` với `paymentMethod: 'CASH'`, `orderType: 'IN_STORE'`, `tableId`, `items`, `couponCode` → thành công thì hiện màn xác nhận + nút "In hóa đơn" → `clearCart()` cho bàn đó → về `TableGrid`. [ĐÃ CẬP NHẬT theo BUSINESS_LOGIC.md ngày 2026-07-21]
  - `MOMO` hiện chỉ là Payment method ghi nhận thủ công/QR tĩnh; MoMo QuickPay endpoint đã bị loại bỏ và không được gọi từ frontend.
  - Chọn `BANKING` (Chuyển khoản): Tạo đơn hàng qua `POST /orders` (`paymentMethod: 'BANKING'`, `orderType: 'IN_STORE'`) → Đơn ở trạng thái `PENDING`. Hiện thông báo hướng dẫn khách chuyển khoản ngân hàng. Nhân viên xác nhận thủ công bằng cách kiểm tra sao kê ngân hàng rồi vào chi tiết đơn để duyệt thành `COMPLETED`. [ĐÃ CẬP NHẬT theo BUSINESS_LOGIC.md ngày 2026-07-21]

### Bước 2.5 — `src/components/common/PrintReceipt.jsx`
- Component ẩn, chỉ hiện khi in (CSS `@media print`).
- Khổ giấy 80mm: `@page { size: 80mm auto; margin: 0; }`.
- Nội dung: tên quán (hardcode tạm), mã đơn, danh sách món + số lượng + giá, tổng tiền, thời gian.
- Trigger bằng `window.print()` khi bấm nút "In hóa đơn".

### ✅ Checklist hoàn thành Sprint 2
- [x] Chọn bàn AVAILABLE → vào đúng màn order của bàn đó
- [x] Thêm/xóa/sửa số lượng sản phẩm trong giỏ hoạt động đúng
- [x] Áp coupon sai → hiện lỗi; áp coupon đúng → trừ đúng số tiền
- [x] Thanh toán CASH → đơn tạo thành công, bàn chuyển OCCUPIED
- [x] Thanh toán MOMO (QR Tĩnh) → chọn Ví MoMo, hiển thị thông tin SĐT + Mã QR tĩnh, nhân viên bấm xác nhận chuyển khoản → đơn hoàn thành COMPLETED [ĐÃ CẬP NHẬT theo Sprint 9]
- [x] Thanh toán BANKING (QR Tĩnh) → chọn Ngân hàng, hiển thị thông tin STK/Tên NH + Mã QR tĩnh, nhân viên bấm xác nhận chuyển khoản → đơn hoàn thành COMPLETED [ĐÃ CẬP NHẬT theo Sprint 9]
- [x] In hóa đơn ra đúng khổ 80mm, không dính phần layout web xung quanh
- [x] F5 giữa chừng khi đang chọn món → giỏ hàng của bàn đó không bị mất


---

## SPRINT 3 — ĐƠN HÀNG & REALTIME

### Bước 3.1 — `src/stores/socketStore.js`
- Khởi tạo 1 instance socket.io-client duy nhất khi user đăng nhập thành công (không tạo mới mỗi lần chuyển trang).
- Gắn token vào `auth: { token }` khi connect nếu backend yêu cầu xác thực socket.
- Expose `socket` instance và các state `isConnected`.
- Disconnect khi logout.

### Bước 3.2 — `src/pages/orders/OrderList.jsx`
- Gọi `GET /orders` với filter `status`, `orderType`, `search`, khoảng ngày — dùng react-query, key cache gồm cả object filter: `['orders', filters]`.
- Badge trạng thái dùng `StatusBadge` component (map màu theo mục 0.3).
- Lắng nghe socket `order:new` → hiện toast + `queryClient.invalidateQueries(['orders'])`.

### Bước 3.3 — `src/pages/orders/OrderDetail.jsx`
- Gọi `GET /orders/:id`, hiện đủ items, payment, history.
- Nút đổi trạng thái: chỉ hiện các trạng thái hợp lệ tiếp theo (PENDING→PROCESSING, PROCESSING→COMPLETED/CANCELLED). Không hiện nút quay lui trạng thái.
- Bọc nút đổi trạng thái trong `ConfirmDialog` trước khi gọi API.

### Bước 3.4 — Tích hợp socket ở `AppLayout` (mức toàn cục)
- `stock:lowAlert` → toast cảnh báo (chỉ hiện cho ADMIN/STAFF).
- `table:statusUpdated` → đã xử lý ở Sprint 2, đảm bảo hoạt động xuyên suốt app chứ không chỉ ở `TableGrid`.

### ✅ Checklist hoàn thành Sprint 3
- [x] Mở 2 tab trình duyệt (1 giả lập STAFF tạo đơn, 1 ADMIN xem list) → tab ADMIN tự cập nhật không cần F5
- [x] Đổi trạng thái đơn hàng đúng luồng, sai luồng thì nút bị ẩn
- [x] Toast cảnh báo tồn kho xuất hiện đúng lúc

---

## SPRINT 4 — DASHBOARD

### Bước 4.1 — `src/pages/dashboard/Overview.jsx`
- 4 metric card trên cùng, gọi `GET /dashboard/overview`.
- 1 biểu đồ doanh thu (`Recharts` AreaChart), gọi `GET /dashboard/revenue?period=daily|weekly|monthly`, có toggle 3 nút chuyển period.
- Bảng top sản phẩm bán chạy: gọi `GET /dashboard/top-products`, hiện dạng bảng đơn giản (KHÔNG dùng chart cột ngang cầu kỳ, giữ tối giản theo đúng bản plan đã rút gọn).
- Toàn bộ số tiền hiển thị `text-terracotta`, format bằng `Intl.NumberFormat('vi-VN')`.

### ✅ Checklist hoàn thành Sprint 4
- [x] Số liệu trên dashboard khớp với dữ liệu thật trong DB (đối chiếu tay ít nhất 1 lần)
- [x] Chart đổi đúng dữ liệu khi bấm daily/weekly/monthly

---

## SPRINT 5 — KHO & THU CHI

### Bước 5.1 — `src/pages/ingredients/IngredientList.jsx`
- Bảng nguyên liệu, dòng nào `currentStock < minStock` thì tô nền `bg-amber` nhẹ.

### Bước 5.2 — Form nhập kho & điều chỉnh kho
- `StockImport`: form thêm số lượng nhập, gọi `POST /stock/imports`.
- `StockAdjustment`: BẮT BUỘC có trường lý do (`reason`), không cho submit nếu để trống — validate bằng Zod.

### Bước 5.3 — `src/pages/cash/CashTransactionList.jsx`
- Danh sách thu/chi, form tạo mới (chọn INCOME/EXPENSE, số tiền, mô tả, `expenseCategoryId` nếu là EXPENSE).
- Card tổng hợp: tổng thu, tổng chi, lợi nhuận ròng, gọi `GET /cash-transactions/summary`.

### ✅ Checklist hoàn thành Sprint 5
- [x] Nhập kho xong → số tồn kho tăng đúng
- [x] Điều chỉnh kho không nhập lý do → bị chặn submit (**audit thực tế**: POST với reason="" → 422 BLOCKED, POST với reason "abc" <10 ký tự → 422 BLOCKED)
- [x] Tạo khoản chi thủ công → tổng hợp quỹ cập nhật đúng (**audit thực tế**: GET /cash-transactions/summary trả đúng totalIncome=417300)

---

## SPRINT 6 — QUẢN LÝ QUẢN TRỊ (DANH MỤC, SẢN PHẨM, MÃ GIẢM GIÁ, NHÂN VIÊN)

### Bước 6.1 — `src/pages/categories/CategoryList.jsx`
- Bảng danh mục sản phẩm, hiển thị số sản phẩm hoạt động trong danh mục, nút Sửa/Xóa.
- Modal Thêm/Sửa bằng React Hook Form + Zod (`name` bắt buộc, `description` tùy chọn).
- Xóa bọc ConfirmDialog, hiển thị lỗi Toast tiếng Việt từ backend khi bị chặn xóa do còn sản phẩm hoạt động (400 Bad Request). Tự động khôi phục danh mục đã xóa mềm khi tạo mới trùng tên (201 Created).

### Bước 6.2 — `src/pages/products/ProductList.jsx` + `ProductForm.jsx`
- `ProductList.jsx`: Bảng danh sản phẩm kèm ảnh thu nhỏ (hoặc khung ký tự chữ cái đầu), bộ lọc danh mục, ô tìm kiếm tên, badge trạng thái (`ACTIVE`, `OUT_OF_STOCK`, `DISCONTINUED`), nút Thêm/Sửa/Xóa.
- `ProductForm.jsx`: Trang Form dùng chung Thêm/Sửa (`/products/new` và `/products/edit/:id`). Upload ảnh đại diện với FormData (tên field `"image"`), validate Zod file ảnh `≤ 5MB` và đúng định dạng `.jpg`, `.jpeg`, `.png`, `.webp`, `.gif`.

### Bước 6.3 — `src/pages/coupons/CouponList.jsx`
- Bảng mã giảm giá: Mã (tự động uppercase), loại (`PERCENTAGE`/`FIXED`), giá trị giảm, đơn tối thiểu, trần tối đa, giới hạn sử dụng, khoảng thời gian hiệu lực, nút Sửa/Xóa.
- Modal Thêm/Sửa validate Zod `endDate > startDate`. Xóa bọc ConfirmDialog, bắt lỗi `error.response?.data?.message` khi có đơn `PENDING`/`PROCESSING` đang áp dụng.

### Bước 6.4 — `src/pages/users/UserList.jsx`
- Bảng tài khoản nhân viên: Họ tên, email, số điện thoại (`phone`), badge vai trò (`ADMIN`/`STAFF`), trạng thái (`ACTIVE`/`INACTIVE`), nút Sửa/Khóa tài khoản.
- Form Thêm nhân viên chọn vai trò hạn chế trong `ADMIN` và `STAFF`.
- Phân quyền role dùng `POST /api/v1/users/:id/roles` (`{ roleIds }`).
- Khóa tài khoản bọc ConfirmDialog (soft delete sang `INACTIVE`), đăng nhập lại bị từ chối.

### ✅ Checklist hoàn thành Sprint 6
- [x] Thêm/sửa/xóa danh mục hoạt động đúng, xóa danh mục còn sản phẩm bị chặn đúng thông báo (400 Bad Request: "Không thể xóa danh mục này vì vẫn còn sản phẩm đang hoạt động...")
- [x] Tự động khôi phục danh mục bị xóa mềm khi tạo mới trùng tên (201 Created)
- [x] Thêm/sửa sản phẩm kèm upload ảnh thành công qua FormData với key `"image"`, tự dọn dẹp ảnh cũ qua backend Storage Module
- [x] Thêm/sửa mã giảm giá, tự động uppercase mã, validate ngày tháng và trần giảm giá %
- [x] Xóa mã giảm giá dính đơn chưa hoàn thành bị chặn và hiển thị đúng câu thông báo từ backend
- [x] Khóa tài khoản nhân viên → chuyển `status: INACTIVE` (soft delete) và chặn đăng nhập
- [x] Phân quyền nhân viên qua API `POST /users/:id/roles`
- [x] Tất cả các route Sprint 6 bọc trong `RoleGuard allowedRoles={['ADMIN']}`, STAFF bị chặn 403
- [x] `npm run build` thành công 100%, không dính lỗi bundle hay import

---

## SPRINT 9 — QUẢN LÝ TÀI KHOẢN NHẬN TIỀN (`PaymentAccount`) & QR TĨNH

### Bước 9.1 — API & Custom Hooks (`paymentAccountApi.js`, `usePaymentAccounts.js`)
- `getPaymentAccounts`: Lấy danh sách tất cả tài khoản.
- `getActivePaymentAccount`: Lấy thông tin tài khoản active theo `type` (`MOMO`/`BANKING`).
- `createPaymentAccount` / `updatePaymentAccount`: Upload ảnh mã QR tĩnh qua backend Storage Module bằng `FormData` key `"image"`.
- `deletePaymentAccount`: Xóa tài khoản nhận tiền và tự động dọn ảnh qua Storage Module.

### Bước 9.2 — Trang Admin Quản lý Tài khoản (`src/pages/payment-accounts/PaymentAccountList.jsx`)
- Phân quyền: Đã đăng ký route `/payment-accounts` bọc trong `RoleGuard allowedRoles={['ADMIN']}`.
- Bảng danh sách: Phương thức (`CASH`/`MOMO`/`BANKING`), Tên chủ TK / Mô tả, Số TK / SĐT, Ngân hàng, Xem trước ảnh QR tĩnh, Trạng thái `isActive` switch/badge, Nút Sửa/Xóa.
- Dynamic Zod validation:
  - `type = CASH`: `accountName` (mô tả quỹ) bắt buộc. `accountNumber`/`bankName`/`image` optional.
  - `type = MOMO`: `accountName`, `accountNumber` (SĐT) bắt buộc.
  - `type = BANKING`: `accountName`, `accountNumber` (STK), `bankName` bắt buộc.

### Bước 9.3 — Component `TransferPaymentStep.jsx` & Cập nhật `PaymentModal.jsx`
- `PaymentModal.jsx`: Hỗ trợ 3 tùy chọn thanh toán (`CASH`, `MOMO`, `BANKING`).
- Đối với `CASH`: Tự động hoàn tất instant, KHÔNG gọi API `GET /payment-accounts/active`.
- Đối với `MOMO` / `BANKING`: Render `TransferPaymentStep.jsx` hiển thị Mã QR tĩnh (public storage URL), Tên chủ TK, Số TK, Tên NH, Số tiền cần chuyển, Nội dung chuyển khoản kèm nút Sao chép.
- Cảnh báo dự phòng (Fallback): Nếu Admin chưa bật active tài khoản nào, hiện thông báo vàng *"Chưa cấu hình tài khoản nhận tiền cho phương thức này. Vui lòng liên hệ Admin!"* và vô hiệu hóa nút xác nhận.

### ✅ Checklist hoàn thành Sprint 9
- [x] Migration Prisma thêm bảng `payment_accounts` thành công trên Supabase DB.
- [x] CRUD API `/api/v1/payment-accounts` đầy đủ phân quyền ADMIN, upload ảnh QR tĩnh và tự động dọn ảnh cũ qua Storage Module.
- [x] Màn hình Admin `PaymentAccountList.jsx` validate Zod động theo `type` (CASH/MOMO/BANKING).
- [x] `PaymentModal.jsx` hiển thị 3 phương thức thanh toán. Nhánh `CASH` tự động hoàn tất siêu nhanh mà không gọi API active.
- [x] Nhánh `MOMO` & `BANKING` hiển thị đúng ảnh QR tĩnh, tên chủ TK, số TK, ngân hàng và sao chép mã đơn.
- [x] Nút "Xác nhận đã nhận chuyển khoản" cập nhật trạng thái đơn sang `COMPLETED`, đóng modal và dọn sạch giỏ hàng.
- [x] `npm run build` chạy thành công 100% không lỗi syntax hay bundle.

---

## SPRINT 10 — CÔNG THỨC CHẾ BIẾN (`ProductRecipe`), NGUYÊN LIỆU MASTER & CÔNG CỤ QUY ĐỔI BAO BÌ

### Bước 10.1 — CRUD Nguyên liệu Master (`IngredientList.jsx` & `IngredientFormModal.jsx`)
- `IngredientFormModal.jsx`: Modal React Hook Form + Zod khai báo nguyên liệu master theo **Đơn vị cơ sở** (`name`, `unit`, `minStock`, `costPerUnit`).
- `IngredientList.jsx`: Thêm nút "+ Thêm nguyên liệu", nút Sửa, nút Xóa bọc `ConfirmDialog`. Khi xóa nguyên liệu dính công thức sản phẩm, hiển thị toast thông báo lỗi tiếng Việt (HTTP 400 Bad Request).

### Bước 10.2 — Section Công thức & COGS trong `ProductForm.jsx`
- Section **"Nguyên liệu / Hàng hóa trừ kho cho 1 đơn vị bán"**:
  - Render danh sách các dòng nguyên liệu (`ingredientId`, `quantityUsed`, nhãn `unit` cơ sở).
  - Nút "Thêm nguyên liệu" tạo dòng mới, nút icon Xóa dòng.
  - Tính toán **Giá vốn ước tính (COGS)** tự động realtime: `COGS = sum(quantityUsed * costPerUnit)`.
  - Validate: Bắt buộc chọn ít nhất 1 dòng nguyên liệu khi sản phẩm ở trạng thái `ACTIVE` hoặc `OUT_OF_STOCK`.
  - Chuỗi hóa `ingredients` thành JSON string trong `FormData.append('ingredients', JSON.stringify(validIngredients))`.

### Bước 10.3 — Máy tính quy đổi bao bì trong `StockImport.jsx`
- Khối công cụ phụ trợ (Transient Calculator Helper) cho phép nhập: `[Số lượng bao/thùng]` x `[Định lượng 1 bao/thùng]`.
- Tự động nhân quy đổi và điền vào ô `quantity` (Đơn vị cơ sở).

### ✅ Checklist hoàn thành Sprint 10
- [x] Thêm/sửa/xóa Nguyên liệu master bằng Đơn vị cơ sở (`g`, `ml`, `cái`...) hoạt động chính xác.
- [x] `ProductForm.jsx` khai báo công thức cho sản phẩm, tính toán COGS ước tính chính xác.
- [x] Gửi `ingredients` dưới dạng JSON string qua `FormData` thành công lên API backend.
- [x] Bắt buộc công thức cho món `ACTIVE`/`OUT_OF_STOCK`, hiển thị toast báo lỗi rõ ràng nếu chưa chọn nguyên liệu.
- [x] Công cụ máy tính quy đổi bao bì trong `StockImport.jsx` tính toán chính xác số lượng đơn vị cơ sở.
- [x] `npm run build` chạy thành công 100% không lỗi syntax hay bundle.

---

## SPRINT 11 — QUẢN LÝ BÀN ĂN (FULL CRUD & RESERVED STATUS) & BỔ SUNG MENU ADMIN

### Bước 11.1 — Bổ sung Nút Menu Sidebar Admin (`menuConfig.js`)
- Thêm `{ label: 'Quản lý bàn', path: '/tables', icon: 'Grid' }` và `{ label: 'Tài khoản nhận tiền', path: '/payment-accounts', icon: 'CreditCard' }` vào `MENU_CONFIG.ADMIN`.

### Bước 11.2 — Status Badge & Thẻ Bàn `RESERVED`
- `StatusBadge.jsx`: Định dạng màu badge `RESERVED` xanh dương nhạt (`bg-blue-100 text-blue-800 border-blue-200`, nhãn "Đặt trước").
- `TableGrid.jsx`: Render thẻ bàn `RESERVED` kèm thông tin khu vực/chỗ ngồi và nút thao tác nhanh "Nhận bàn" (`RESERVED` $\rightarrow$ `OCCUPIED`) và "Hủy đặt" (`RESERVED` $\rightarrow$ `AVAILABLE`). Thêm `disabled={updateStatusMutation.isPending}` chống double-click client-side.

### Bước 11.3 — Màn hình Admin Quản lý Bàn ăn (`TableList.jsx`)
- Xây dựng màn hình `/tables` hỗ trợ lọc theo khu vực (`zone`) với fallback `"Khu vực chính"` cho bàn cũ, lọc theo trạng thái (`AVAILABLE`, `OCCUPIED`, `RESERVED`).
- Modal Thêm/Sửa bằng React Hook Form + Zod (`tableName`, `zone`, `capacity`, `status`).
- Xóa bàn bọc `ConfirmDialog`, hiển thị toast báo lỗi tiếng Việt nếu bàn bị từ chối xóa do đang `OCCUPIED`/`RESERVED` hoặc có đơn chưa hoàn thành.

### ✅ Checklist hoàn thành Sprint 11
- [x] Đã thêm 2 mục menu Sidebar Admin cho `/tables` và `/payment-accounts`.
- [x] Màn hình Admin `TableList.jsx` CRUD bàn ăn, chọn khu vực, chỗ ngồi và trạng thái hoạt động chính xác.
- [x] `TableGrid.jsx` hiển thị trạng thái `RESERVED` và hỗ trợ chuyển trạng thái "Nhận bàn" / "Hủy đặt".
- [x] `StatusBadge.jsx` định dạng màu badge `RESERVED` xanh dương chuẩn visual hierarchy.
- [x] `npm run build` chạy thành công 100% không lỗi syntax hay bundle.

---

## SPRINT 12 — GIAO DIỆN KHÁCH HÀNG (CUSTOMER FRONTEND & REALTIME ORDER TRACKING)

### Bước 12.1 — Store Giỏ hàng Client-Side (`customerCartStore.js`)
- Tạo Zustand store `useCustomerCartStore` kết hợp middleware `persist` lưu `localStorage` key `customer-cart-storage`.
- Customer checkout payment methods: `CASH` (COD) and `BANKING` (static bank QR).

### Bước 12.2 — Layout & Socket.IO Listener Realtime (`CustomerLayout.jsx`)
- Tách biệt khu vực Customer dưới layout `CustomerLayout.jsx`, `CustomerHeader.jsx`, `CustomerFooter.jsx`.
- Tích hợp Socket.IO Listener: Lắng nghe event `order:statusUpdated`, nảy Toast notification khi đơn hàng đổi trạng thái (chế biến, hoàn thành, hủy) và tự động invalidate React Query cache (`['customer-orders']`, `['customer-order', id]`).

### Bước 12.3 — Các Màn hình Khách hàng (`src/pages/customer/`)
- `MenuList.jsx`: Danh sách sản phẩm public, filter danh mục, thanh tìm kiếm.
- `ProductDetailModal.jsx`: Modal xem ảnh lớn, mô tả sản phẩm, tăng/giảm số lượng và ô nhập ghi chú món.
- `CartPage.jsx`: Giỏ hàng, áp dụng mã giảm giá (`POST /coupons/validate`).
- `CheckoutPage.jsx`: Chọn địa chỉ giao hàng (hoặc thêm địa chỉ mới), chọn PTTT.
- `OrderSuccessPage.jsx`: Màn hình đặt hàng thành công kèm Khung Chuyển Khoản QR VietQR.
- `MyOrdersPage.jsx`: Lịch sử đơn hàng của tôi với tabs filter trạng thái.
- `MyOrderDetailPage.jsx`: Chi tiết đơn hàng kèm Timeline tiến trình 3 bước (`OrderStatusHistory`).
- `MyAddressesPage.jsx`: Sổ địa chỉ giao hàng (CRUD + Đặt mặc định).
- `CustomerLogin.jsx` & `CustomerRegister.jsx`: Đăng nhập/đăng ký khách hàng.

### ✅ Checklist hoàn thành Sprint 12
- [x] Source giao diện khách hàng đã có; Phase 1–2 đã tái nghiệm thu bằng component/unit test, các browser E2E còn mở cho Phase 10.
- [x] Store `customerCartStore.js` lưu `localStorage` xử lý mượt mà giỏ hàng client-side.
- [x] Phase 9 đã runtime-test JWT handshake và room isolation bằng Socket.IO server/client thật: Order chỉ tới owner + staff, USER khác không nhận.
- [x] `IndexRedirect` tự động điều hướng role `USER` về `/menu`.
- [x] Phase 2 `npm run build` thành công: 2749 modules, 1.75s; còn cảnh báo chunk lớn cho Phase 10.

---

## QUY TẮC CHUNG KHI CODE (áp dụng mọi sprint)

1. Mỗi module API (`productApi.js`, `orderApi.js`...) chỉ export các hàm gọi axios thuần, KHÔNG chứa logic xử lý UI.
2. Mỗi hook trong `src/hooks/` chỉ được wrap react-query (`useQuery`/`useMutation`), KHÔNG viết logic gọi axios trực tiếp trong component.
3. Toàn bộ text hiển thị cho người dùng viết bằng tiếng Việt có dấu.
4. Không dùng `alert()`/`confirm()` mặc định của trình duyệt — dùng `ConfirmDialog` (shadcn Dialog) hoặc `toast`.
5. Sau mỗi sprint, chạy lại TOÀN BỘ checklist của sprint đó trước khi báo "xong" — nếu có mục fail thì sửa xong mới coi là hoàn thành sprint, không được nhảy sang sprint sau khi còn mục fail.
6. Nếu gặp API trả về cấu trúc khác với những gì tài liệu API mô tả, DỪNG LẠI, không tự đoán field, hỏi lại để xác nhận.

### Phase 2 — Fulfillment đã tái nghiệm thu
- [x] Checkout gửi `fulfillmentType: DELIVERY | TAKEAWAY`.
- [x] Success/history/detail hiển thị fulfillment persisted.
- [x] Frontend 14 files/20 tests, lint exit 0, production build thành công.
- [ ] Integration với DB test và browser E2E chưa chạy; không dùng DB hiện tại.

### Phase 3 — HTTP response contract
- [x] Hooks dùng duy nhất `response.data`.
- [x] Error message cũ vẫn tương thích; backend bổ sung structured `errors`.
- [x] Pagination contract chuyển sang `meta.pagination`.
- [x] Frontend 14 files/20 tests, lint exit 0, production build thành công.
- [ ] DB integration/browser E2E chưa chạy; không dùng database hiện tại.

### Phase 4 — RBAC và public projection
- [x] Category mutation chỉ ADMIN; STAFF vẫn giữ Stock Import và các quyền vận hành đã định nghĩa.
- [x] HTTP matrix bao phủ anonymous, USER, STAFF, ADMIN và USER+STAFF.
- [x] USER Order/Address bị scope theo identity; query `customerId` từ client bị từ chối.
- [x] Menu Product dùng whitelist DTO, không nhận recipe, ingredient, cost hoặc soft-delete metadata.
- [x] Frontend 14 files/20 tests, lint exit 0 với 30 warning legacy, production build 2749 modules thành công.
- [ ] Browser E2E và DB integration chưa chạy; giữ cho Phase 10/database test cô lập.

### Phase 5 — Order integrity & concurrency
- [x] Public HTTP contract không đổi; Order intake backend dùng conditional/idempotent transition.
- [x] Stress tests xác minh one winner cho completion, cancellation, coupon cuối và Table occupancy.
- [x] Frontend 14 files/20 tests; lint exit 0 với 30 warning legacy; build 2749 modules thành công.
- [ ] Migration/DB integration chưa chạy; không dùng database hiện tại.


### Phase 6 — Query performance & locality
- [x] Không đổi public frontend/API contract; tối ưu nằm trong Order intake Implementation.
- [x] Recipe query cố định ở 1 cho 1 hoặc 25 Order items; inventory demand vẫn aggregate chính xác.
- [x] Backend Error Module thống nhất operational failures; backend ESLint sạch.
- [x] Frontend 14 files/20 tests; lint exit 0 với 30 warning legacy; build 2749 modules trong 1.30s.
- [ ] PostgreSQL integration/browser E2E chưa chạy; không dùng database hiện tại.

### Phase 7 — Auth session & Redis
- [x] Axios gửi credential cookie và single-flight refresh cho nhóm request 401 đồng thời.
- [x] Frontend không nhận/lưu refresh token; authStore chỉ giữ user và access JWT.
- [x] Admin/customer logout gọi backend revoke trong `try/finally` rồi xóa local state.
- [x] Frontend 16 files/23 tests; lint exit 0 với 30 warning legacy; build 2749 modules trong 1.45s, JS 1,943.58 kB (gzip 525.84 kB).
- [ ] Redis live/browser E2E chưa chạy; giữ cho test infrastructure cô lập và Phase 10.
- [ ] Access JWT vẫn persist trong localStorage; memory-only storage chưa thuộc Phase 7.
### Phase 8 — Storage Module
- [x] Frontend giữ contract `imageUrl`/`qrImageUrl`, không biết backend dùng Local hay Supabase Adapter.
- [x] Local public URL có backend origin tuyệt đối để `<img>` hoạt động từ frontend origin khác.
- [x] Frontend 16 files/23 tests; lint exit 0 với 30 warning legacy; build 2749 modules trong 1.36s, JS 1,943.58 kB (gzip 525.84 kB).
- [ ] Supabase live/browser E2E chưa chạy; không dùng credentials hoặc dữ liệu production.
### Phase 9 — Authenticated Realtime Delivery

- [x] `socketStore` gửi access JWT qua `auth.token` và expose structured `connectionError` khi handshake bị từ chối.
- [x] Backend join room `user:<id>` và `staff`; Order scoped owner + staff, Table/Stock chỉ staff.
- [x] Order/Table/Stock payload dùng whitelist DTO; không nhận Prisma entity đầy đủ.
- [x] Frontend 17 files/24 tests; lint exit 0 với 30 warning legacy; build 2749 modules trong 1.55s, JS 1,943.79 kB (gzip 525.90 kB).
- [ ] Browser E2E/reverse proxy/TLS chưa chạy; giữ cho Phase 10/deployment readiness.
- [ ] Luồng là server-push, không có client command/ack; không gọi là two-way.

### Phase 10 — Frontend quality & bundle

- [x] Cart persistence có version và migration cho snapshot cũ.
- [x] Customer error/loading/empty states, keyboard controls và mobile navigation có component tests.
- [x] Admin/customer screens được lazy-load; bundle gate xanh với 94 JS assets và entry 350,188 bytes.
- [x] Frontend 23 files/32 tests; lint exit 0 với 30 warning legacy; production build 2751 modules trong 1.13s.
- [ ] Browser E2E menu → cart → auth → checkout → history → realtime chưa chạy vì browser runtime không khả dụng.
## STAFF POS - COUNTER TAKEAWAY (implemented 2026-07-26)

- [x] Reuse `/pos/order/:tableId` with frontend token `counter`; never send the sentinel to the API.
- [x] Persist one independent `carts.counter` draft per device and clear it without affecting table carts.
- [x] Add an accessible table-map shortcut and counter-specific title/status copy.
- [x] Send `orderType: IN_STORE`, `tableId: null`, and no fulfillment/address fields.
- [x] CASH clears after successful POST; BANKING clears only after manual confirmation against the static bank QR.
- [x] Project counter orders as `Mang đi tại quầy` in list, detail and receipt.
- [x] Verified frontend: 34 files / 57 tests; lint exit 0 with 29 existing warnings; production build passed.
- [x] Integration suite: 3 files / 26 tests passed on isolated Supabase test with exit code 0, including `IN_STORE + CASH + tableId:null` and unchanged Table states.
- [ ] Browser smoke remains open because this session exposed no browser runtime.

`ONLINE + TAKEAWAY` remains the customer flow and is not changed by this feature.
