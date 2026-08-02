# Review implementation tasks

Các task thực hiện tuần tự. Chỉ chuyển task kế tiếp khi acceptance criteria của task hiện tại đã đạt.

## Task 1 — Database schema and safe migration

**Type:** AFK  
**Blocked by:** None

### What to build

Thêm Review vào Prisma/PostgreSQL và áp dụng migration an toàn lên `DATABASE_URL` theo quy trình create-only, đọc SQL, deploy, status và generate.

### Acceptance criteria

- [x] Ghi lại `git status --short` trước khi sửa.
- [x] Prisma có model Review, enum application `ReviewRating` mapped xuống `review_rating_enum`, reverse relations và indexes đã duyệt.
- [x] Migration được tạo bằng `--create-only` và toàn bộ SQL được kiểm tra trước khi apply.
- [x] SQL không DROP/ALTER bảng hiện hữu; ALTER nếu có chỉ nhắm `reviews`.
- [x] `migrate deploy`, `migrate status` và `prisma generate` thành công trên DB chính.
- [x] `schema.postgresql.sql` chỉ bổ sung phần Review; diff đã được kiểm tra.
- [x] Schema integrity/snapshot tests pass.

## Task 2 — Customer Review API via TDD

**Type:** AFK  
**Blocked by:** Task 1

### What to build

Tạo tracer-bullet `POST /orders/:id/review` qua route, controller, service và Joi validation.

### Acceptance criteria

- [x] Viết từng test RED rồi implementation GREEN cho success, auth/role, ownership, Order missing/not completed, duplicate và validation.
- [x] Response `201` theo contract hiện hành và không chứa AI fields.
- [x] Prisma `P2002` được map thành `409`.
- [x] Backend tests liên quan pass.

## Task 3 — Order Review projection via TDD

**Type:** AFK  
**Blocked by:** Task 2

### What to build

Bổ sung projection Review tối thiểu vào `GET /orders` bằng cùng Prisma query.

### Acceptance criteria

- [x] Test RED/GREEN xác minh `review:null` hoặc `{id,rating,comment,createdAt}`.
- [x] Không trả AI fields và không phát sinh N+1.
- [x] Các consumer Order hiện tại vẫn tương thích.

## Task 4 — Admin Review list via TDD

**Type:** AFK  
**Blocked by:** Task 3

### What to build

Tạo `GET /admin/reviews` với ADMIN auth, rating/date filters, pagination và newest-first sorting.

### Acceptance criteria

- [x] Test RED/GREEN cho authorization, list, filters, pagination và sort.
- [x] Date chỉ nhận `YYYY-MM-DD`; full timestamp/ngày không tồn tại/range ngược bị từ chối với message cụ thể.
- [x] Backend dựng biên ICT `00:00:00+07:00` và `23:59:59+07:00`.
- [x] Response admin không có AI fields và có Order/customer projections.

## Task 5 — Review analytics via TDD

**Type:** AFK  
**Blocked by:** Task 4

### What to build

Tạo `GET /admin/reviews/analytics` trả một tổng quan theo date range.

### Acceptance criteria

- [x] Test RED/GREEN cho counts, percentages và empty dataset.
- [x] Không nhận `period`, rating hoặc pagination.
- [x] Date-only validation và ICT boundaries giống admin list.
- [x] Không trả `NaN`; đủ cả ba rating keys.

## Task 6 — Groq on-demand analytics report via TDD

**Type:** AFK  
**Blocked by:** Task 5

### What to build

Tích hợp groq-sdk vào Analytics: chỉ gọi khi ADMIN gửi generateReport=true, phân tích tối đa 50 comment mới nhất và không lưu kết quả vào Review.

### Acceptance criteria

- [x] Test RED/GREEN cho success, không có comment, API/JSON error, timeout và timer cleanup.
- [x] Dùng model openai/gpt-oss-120b, JSON Object Mode và timeout 15 giây.
- [x] Analytics thường không gọi Groq; lỗi AI vẫn giữ response thống kê HTTP 200.
- [x] Response on-demand dùng aiReport, aiReportError, aiReportMeta.
- [x] .env.example chỉ có placeholder GROQ_API_KEY.
## Task 7 — Frontend Review data layer

**Type:** AFK  
**Blocked by:** Tasks 2–6

### What to build

Thêm Review API module và React Query hooks/keys.

### Acceptance criteria

- [x] Create/list/analytics gọi đúng endpoints và params.
- [x] Customer success/conflict invalidate đúng `customer-orders` và `customer-order`.
- [x] Admin keys là `admin-reviews` và `admin-review-analytics`.

## Task 8 — Customer Review UI

**Type:** AFK  
**Blocked by:** Task 7

### What to build

Xây ReviewModal và tích hợp nút/badge trên MyOrders theo design system hiện hữu.

### Acceptance criteria

- [x] Modal có rating, comment 500 ký tự, loading/error và keyboard behavior.
- [x] `409` đóng modal, reset, toast đúng câu và invalidate cache.
- [x] COMPLETED chưa review hiện nút; đã review hiện badge rating.
- [x] Nút trong Order card không kích hoạt navigation.
- [x] Component tests pass.

## Task 9 — Admin Review management UI

**Type:** AFK  
**Blocked by:** Task 7

### What to build

Xây trang `/reviews` gồm báo cáo nhanh và danh sách Review, thêm ADMIN route/sidebar.

### Acceptance criteria

- [x] Day/month UI chỉ gửi `YYYY-MM-DD` start/end, không gửi period.
- [x] List có filters/pagination/loading/error/empty; báo cáo AI dùng mutation riêng và mỗi click tạo request mới.
- [x] Route/sidebar chỉ hiện cho ADMIN.
- [x] Component tests, lint và build pass.

## Task 10 — Documentation synchronization

**Type:** AFK  
**Blocked by:** Tasks 1–9

### What to build

Cập nhật toàn bộ tài liệu Current và cấu hình mẫu đã duyệt để phản ánh Review runtime thực tế.

### Acceptance criteria

- [x] API, business rules, domain model và frontend architecture được cập nhật đúng section.
- [x] Database schema audit/system overview có counts và migration chain mới.
- [x] Snapshot và `.env.example` được xác nhận đồng bộ.
- [x] Không sửa tài liệu lịch sử.

## Task 11 — Full verification and handoff

**Type:** AFK  
**Blocked by:** Tasks 1–10

### What to build

Chạy toàn bộ verification phù hợp và lập báo cáo bằng log thật.

### Acceptance criteria

- [x] Backend unit/integration và schema tests có log thật.
- [x] Frontend tests/lint/build có log thật.
- [x] Groq smoke test được tách rõ khỏi mock tests; không tuyên bố nếu chưa chạy.
- [x] Ghi `git status --short` sau cùng và danh sách file Review tạo/sửa.
- [x] Báo trạng thái hoàn thành của cả 11 task.
