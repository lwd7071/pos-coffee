# Bản đồ tài liệu POS

Tài liệu được chia thành phần hiện hành (`common`, `backend`, `frontend`) và lịch sử triển khai (`history`). Khi nội dung lịch sử khác code hiện tại, tài liệu hiện hành là nguồn tham chiếu ưu tiên.

## Người mới bắt đầu

1. [System Overview](./common/system-overview.md)
2. [Thuật ngữ](./common/glossary.md)
3. [Domain model](./common/domain-model.md)
4. [Quy tắc nghiệp vụ](./common/business-rules.md)
5. [API backend](./backend/api.md)
6. [Kiến trúc frontend](./frontend/architecture.md)

## Backend developer

- [API reference](./backend/api.md)
- [Database schema audit](./backend/database-schema-audit.md)
- [Lịch sử Phase 00–09](./history/backend/phases/)
- [Phase reviews](./history/backend/reviews/)

## Frontend developer

- [Frontend architecture](./frontend/architecture.md)
- [Frontend roadmap lịch sử](./history/frontend/roadmap.md)
- [Sprint 11](./history/frontend/sprint-11.md)
- [Sprint 12](./history/frontend/sprint-12.md)
- [Phase 10 Frontend Quality](./history/frontend/phase-10-frontend-quality.md)

## Mentor/reviewer

1. [Project roadmap lịch sử](./history/project-roadmap.md)
2. [Backend phases](./history/backend/phases/)
3. [Backend reviews](./history/backend/reviews/)
4. [Frontend history](./history/frontend/)
5. [Schema audit hiện hành](./backend/database-schema-audit.md)

## Quy ước trạng thái

- **Current**: phản ánh code hiện tại.
- **Historical**: phản ánh một thời điểm triển khai; số test và giới hạn được giữ nguyên.
- **Superseded**: quyết định cũ đã được thay thế; xem liên kết `Current reference`.

Không lưu credential, connection string có password, access token, Redis password hoặc Supabase service-role key trong tài liệu.
