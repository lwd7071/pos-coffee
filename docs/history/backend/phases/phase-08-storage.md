# Phase 8 — Storage Module với hai Adapter

> **Status:** Historical
> **Primary ownership:** Backend
> **Cross-stack impact:** No
> **Current reference:** [Current documentation](../../../README.md)
> Metrics, limits, and conclusions below are historical snapshots. Current documentation takes precedence.

**Trạng thái:** Hoàn tất trong workspace ngày 2026-07-24. Dừng trước Phase 9.

## Before

- `uploadMiddleware.js` vừa parse multipart vừa biết Supabase SDK, bucket, upload, public URL và delete.
- Product và PaymentAccount gọi trực tiếp các helper mang tên provider.
- Filename ghép timestamp/`Math.random()` và giữ extension do client cung cấp.
- Chỉ kiểm tra MIME do client khai báo; không kiểm tra magic bytes.
- Không có filesystem Adapter để chạy local integration cô lập.
- Public URL local chưa tồn tại.

## After

### Interface và hai Adapter

Storage Module có Interface nhỏ:

- `upload(file, folder) -> public URL`
- `delete(publicUrlOrPath) -> boolean`
- `publicUrl(storagePath) -> public URL`

Implementation che random filename, canonical extension, MIME/magic-byte/size validation, storage-path validation, public URL resolution và cleanup semantics.

Hai Adapter tại Seam thật:

- `LocalFilesystemStorageAdapter`: ghi/xóa dưới một root directory đã resolve, dùng `writeFile(..., { flag: 'wx' })`, chặn escape khỏi root và phục vụ file qua Express static route.
- `SupabaseStorageAdapter`: upload/remove/getPublicUrl qua Supabase SDK; client được lazy-load nên local runtime không cần Supabase credentials.

Product, PaymentAccount và multipart middleware không còn biết provider. `app.js` là composition root duy nhất cần biết khi nào mount local static delivery.

### Security và lifecycle

- Filename dùng UUID ngẫu nhiên; không dùng original filename.
- Extension được chọn từ MIME đã cho phép: JPEG, PNG, GIF hoặc WebP.
- Magic bytes phải khớp MIME; size được kiểm tra bằng độ dài buffer thật, mặc định tối đa 5 MiB.
- Folder và storage path từ caller bị validate; `..`, absolute path, backslash và ký tự ngoài allow-list bị từ chối.
- Nếu upload thành công nhưng không tạo được public URL, Module best-effort delete object vừa tạo và giữ nguyên lỗi gốc.
- Nếu cleanup provider thất bại sau khi persistence đã commit, `delete()` log lỗi và trả `false`; nó không biến một DB success thành HTTP failure hoặc khiến controller xóa nhầm ảnh mới.
- Product HTTP regression test chứng minh file local mới bị xóa khi Product persistence từ chối request.

### Configuration

```env
STORAGE_PROVIDER="local" # local | supabase
LOCAL_STORAGE_ROOT="./uploads"
LOCAL_STORAGE_PUBLIC_URL="http://localhost:3000/uploads"
STORAGE_MAX_FILE_SIZE_BYTES=5242880
```

Khi `STORAGE_PROVIDER=supabase`, dùng `SUPABASE_URL`, `SUPABASE_SECRET_KEY` và `SUPABASE_BUCKET`. Nếu biến provider bị bỏ trống, runtime giữ mặc định `supabase` để tương thích deployment cũ.

## TDD tracer bullets

1. Local upload/public URL/delete:
   - RED: không tìm thấy `src/modules/storage/index.js`.
   - GREEN: round-trip qua thư mục tạm thật.
2. MIME spoofing:
   - RED: `image/png` với bytes giả vẫn được ghi.
   - GREEN: `400 INVALID_FILE_CONTENT`.
3. Upload/delete traversal:
   - RED: Adapter ném plain Error.
   - GREEN: `400 INVALID_STORAGE_PATH`.
4. Supabase contract:
   - RED: `SupabaseStorageAdapter is not a constructor`.
   - GREEN: cùng Interface upload/public URL/delete với mock SDK Adapter.
5. Runtime selection:
   - RED: thiếu `storage/runtime.js`.
   - GREEN: `STORAGE_PROVIDER=local` ghi file vào root cô lập.
6. Provider isolation:
   - RED: middleware và callers còn chứa Supabase imports/names.
   - GREEN: provider knowledge chỉ còn trong Adapter/config/composition root.
7. Local HTTP delivery:
   - RED: `GET /uploads/products/menu.png` trả `404`.
   - GREEN: trả `200` và đúng bytes.
8. Post-commit delete safety:
   - RED: provider cleanup failure bị throw.
   - GREEN: log và resolve `false`.
9. Absolute local public URL:
   - RED: URL bị biến thành `/http://localhost:3000/...`.
   - GREEN: giữ đúng backend origin để frontend tải được ảnh.
10. Upload ownership:
   - RED: upload collision/error vẫn gọi delete path chưa thuộc request.
   - GREEN: chỉ compensating cleanup sau khi Adapter xác nhận upload thành công.
11. Stable delete validation:
   - RED: non-string reference làm Adapter ném `TypeError`.
   - GREEN: Storage Module trả `400 INVALID_STORAGE_PATH` trước Adapter.

## Gate cuối

- Backend `npm test`: **60 test files, 154 tests passed**.
- Backend `npx eslint src tests`: exit 0.
- `npx prisma validate`: schema hợp lệ.
- Storage-specific: **8 test files, 16 tests**; Local Adapter dùng temp directory thật, Supabase dùng mock Adapter.
- Frontend `npm test -- --run`: **16 test files, 23 tests passed**.
- Frontend `npm run lint`: exit 0, còn **30 warning legacy**, không warning mới.
- Frontend `npm run build`: **2749 modules**, **1.36s**; JS chính **1,943.58 kB**, gzip **525.84 kB**, còn chunk warning cho Phase 10.

Unit command tiếp tục loại ba suite Sprint 10–12 phụ thuộc database theo guard Phase 0.

## Chưa xác minh runtime

- Không upload/delete với Supabase project thật vì không sử dụng credentials hoặc dữ liệu production trong nghiệm thu.
- Không có `DATABASE_URL_TEST`, nên không chạy PostgreSQL integration/migration hoặc browser E2E.
- Chuyển provider khi DB còn URL thuộc provider cũ cần kế hoạch migration asset riêng; Module không tự xóa asset thuộc provider khác.
- Local storage là filesystem của một instance; production nhiều instance phải dùng Supabase hoặc shared volume.

Phase 9 Realtime Delivery đã hoàn tất sau phase này; xem [Phase 9 Realtime Delivery](./phase-09-realtime.md).
