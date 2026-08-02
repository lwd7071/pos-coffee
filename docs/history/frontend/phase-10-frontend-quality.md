# Phase 10 — Frontend quality & bundle

> **Status:** Historical
> **Primary ownership:** Frontend
> **Cross-stack impact:** No
> **Current reference:** [Current documentation](../../README.md)
> Metrics, limits, and conclusions below are historical snapshots. Current documentation takes precedence.

> **Superseded payment scope:** Phạm vi CASH/BANKING bên dưới đúng tại thời điểm Phase 10. Runtime hiện hành hỗ trợ `CASH` và QR tĩnh `BANKING/MOMO/VNPAY` khi có active PaymentAccount; xem [Frontend architecture](../../frontend/architecture.md#customer-journey).

Ngày tái nghiệm thu: 2026-07-25.

## Kết quả

- Customer cart persistence có `version: 1` và migration cho snapshot cũ. Migration giữ item nhưng chuẩn hóa `PICKUP` thành `TAKEAWAY`, bỏ address không phù hợp, không tin coupon/discount đã lưu và fallback payment không hợp lệ về `CASH`.
- Menu và Order cards có keyboard semantics; Customer header có điều hướng mobile; payment choices dùng radio group.
- Menu, Order history, Order detail, Address và Checkout phân biệt request error với empty/not-found, dùng chung `CustomerQueryError` có retry.
- Checkout chỉ cho chọn `BANKING` hoặc `CASH`; MoMo được ghi rõ là chưa hỗ trợ.
- Route screens/layouts dùng `React.lazy`; `Suspense` cung cấp loading state và `RouteErrorBoundary` cung cấp recovery state.
- `Sidebar` chỉ import icon thực sự dùng, không kéo toàn bộ `lucide-react` vào AppLayout chunk.

## Bằng chứng TDD và gate

- RED cart: snapshot persist v0 bị bỏ và fallback về state mặc định.
- GREEN cart: `customerCartStore.test.js` xác minh migration qua public Zustand store.
- RED UI: Menu/Order request errors bị hiển thị như empty/not-found; cards không dùng được bằng bàn phím; mobile navigation và payment radiogroup không tồn tại.
- GREEN UI: component tests xác minh retry, keyboard navigation, mobile menu và supported payment choices.
- RED bundle: artifact trước lazy loading chỉ có 1 JS asset, entry `1,943,794` bytes.
- GREEN bundle: `npm run test:bundle` báo 94 JS assets, entry `350,188` bytes; production build không còn chunk warning trên 500 kB.
- Full frontend suite: 23 test files, 32 tests passed.
- Lint: exit 0; còn 30 warning legacy, không có warning mới trong customer files.
- Production build: 2,751 modules transformed, hoàn tất trong 1.13 giây ở lần build cuối.

## Chưa xác minh

- Browser E2E `menu → cart → auth → checkout → history → realtime` chưa chạy: phiên đánh giá không cung cấp browser runtime (browser discovery trả danh sách rỗng).
- Không tuyên bố responsive/keyboard behavior đã được xác minh trên browser thật; bằng chứng hiện tại là component tests, lint và production build.
- Browser E2E vẫn là gate mở, vì vậy Phase 10 chưa được coi là nghiệm thu trọn vẹn để tự động sang Phase 11.

## Verification addendum (2026-07-26)

- Full frontend suite: 34 files / 57 tests passed.
- Lint: exit code 0 with 29 existing warnings.
- Production build: 2,752 modules transformed; entry JS 350.19 kB (gzip 109.56 kB).
- Browser discovery returned an empty browser list, so no real browser journey, console, focus, mobile viewport, or screenshot claim is made.
- The temporary isolated PostgreSQL browser fixture was cleaned after browser discovery failed.
