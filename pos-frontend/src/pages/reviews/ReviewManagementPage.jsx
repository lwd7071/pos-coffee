import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Frown,
  Meh,
  MessageSquareHeart,
  RefreshCw,
  Smile,
  Sparkles,
} from 'lucide-react';
import { useAdminReviewAnalytics, useAdminReviews, useGenerateAdminReviewReport } from '../../hooks/useReviews.js';
import { Badge } from '../../components/ui/badge.jsx';
import { Button } from '../../components/ui/button.jsx';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card.jsx';
import { Input } from '../../components/ui/input.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table.jsx';

const RATING_META = {
  SATISFIED: {
    label: 'Hài lòng',
    icon: Smile,
    className: 'border-sage/30 bg-sage/15 text-sage-dark',
    barClass: 'bg-sage',
  },
  NEUTRAL: {
    label: 'Bình thường',
    icon: Meh,
    className: 'border-amber/30 bg-amber/15 text-amber-dark',
    barClass: 'bg-amber',
  },
  UNSATISFIED: {
    label: 'Chưa hài lòng',
    icon: Frown,
    className: 'border-rust/30 bg-rust/10 text-rust-dark',
    barClass: 'bg-rust',
  },
};

const toDateInput = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getMonthRange = (monthValue) => {
  const [year, month] = monthValue.split('-').map(Number);
  const lastDay = new Date(year, month, 0).getDate();
  return {
    startDate: `${monthValue}-01`,
    endDate: `${monthValue}-${String(lastDay).padStart(2, '0')}`,
  };
};

const formatDateTime = (value) => value
  ? new Date(value).toLocaleString('vi-VN')
  : '—';

export default function ReviewManagementPage() {
  const today = useMemo(() => toDateInput(new Date()), []);
  const currentMonth = today.slice(0, 7);
  const [reportMode, setReportMode] = useState('day');
  const [reportValue, setReportValue] = useState(today);
  const [analyticsFilters, setAnalyticsFilters] = useState({
    startDate: today,
    endDate: today,
  });

  const [rating, setRating] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [filterError, setFilterError] = useState('');
  const [listFilters, setListFilters] = useState({ page: 1, limit: 10 });

  const analyticsQuery = useAdminReviewAnalytics(analyticsFilters);
  const generateReportMutation = useGenerateAdminReviewReport();
  const reviewsQuery = useAdminReviews(listFilters);
  const analytics = generateReportMutation.data?.data || analyticsQuery.data?.data;
  const reviews = reviewsQuery.data?.data || [];
  const pagination = reviewsQuery.data?.meta?.pagination || {
    page: listFilters.page,
    limit: listFilters.limit,
    total: 0,
    totalPages: 0,
  };

  const runQuickReport = (generateReport = false) => {
    if (!reportValue) return;
    const range = reportMode === 'day'
      ? { startDate: reportValue, endDate: reportValue }
      : getMonthRange(reportValue);

    if (generateReport) {
      generateReportMutation.mutate(range);
      return;
    }

    generateReportMutation.reset();
    setAnalyticsFilters(range);
  };

  const applyListFilters = () => {
    if (startDate && endDate && endDate < startDate) {
      setFilterError('Đến ngày phải cùng ngày hoặc sau từ ngày.');
      return;
    }
    setFilterError('');
    setListFilters({
      page: 1,
      limit: listFilters.limit,
      ...(rating !== 'ALL' && { rating }),
      ...(startDate && { startDate }),
      ...(endDate && { endDate }),
    });
  };

  const clearListFilters = () => {
    setRating('ALL');
    setStartDate('');
    setEndDate('');
    setFilterError('');
    setListFilters({ page: 1, limit: 10 });
  };

  const changePage = (page) => {
    setListFilters((current) => ({ ...current, page }));
  };

  return (
    <div className="space-y-6 font-sans">
      <div className="flex flex-col gap-2 border-b border-cream-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-1 text-xs font-bold uppercase tracking-[0.18em] text-terracotta">Tiếng nói khách hàng</p>
          <h2 className="text-2xl font-bold text-coffee">Quản lý đánh giá</h2>
          <p className="mt-1 text-sm text-coffee-light">Theo dõi mức độ hài lòng và phản hồi sau mỗi đơn hàng.</p>
        </div>
        <Badge variant="outline" className="border-sage/30 bg-sage/10 px-3 py-1 text-sage-dark">
          <Sparkles /> Phân tích bởi Groq AI
        </Badge>
      </div>

      <section aria-labelledby="quick-report-title" className="space-y-4">
        <Card className="gap-0 overflow-hidden rounded-2xl border-cream-border bg-cream-card py-0 shadow-sm">
          <CardHeader className="border-b border-cream-border bg-cream py-4 text-coffee">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <CardTitle id="quick-report-title" className="flex items-center gap-2 text-lg font-bold">
                  <BarChart3 className="h-5 w-5 text-amber-dark" /> Báo cáo nhanh
                </CardTitle>
                <p className="mt-1 text-xs text-coffee-light">Chọn một ngày hoặc một tháng để xem một tổng quan duy nhất.</p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="flex rounded-xl bg-cream-dark p-1" aria-label="Kiểu báo cáo">
                  {[
                    { value: 'day', label: 'Theo ngày' },
                    { value: 'month', label: 'Theo tháng' },
                  ].map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => {
                        setReportMode(option.value);
                        setReportValue(option.value === 'day' ? today : currentMonth);
                      }}
                      className={`rounded-lg px-3 py-2 text-xs font-bold transition ${
                        reportMode === option.value ? 'bg-white text-coffee shadow-sm' : 'text-coffee-light hover:text-coffee'
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
                <Input
                  aria-label={reportMode === 'day' ? 'Ngày báo cáo' : 'Tháng báo cáo'}
                  type={reportMode === 'day' ? 'date' : 'month'}
                  value={reportValue}
                  onChange={(event) => setReportValue(event.target.value)}
                  className="border-cream-border bg-white text-coffee font-medium sm:w-44"
                />
                <Button type="button" onClick={() => runQuickReport(false)} variant="outline" className="border-cream-border bg-white font-bold text-coffee hover:bg-cream-dark">
                  Xem báo cáo
                </Button>
                <Button type="button" onClick={() => runQuickReport(true)} disabled={generateReportMutation.isPending} className="bg-terracotta font-bold text-white hover:bg-rust">
                  <Sparkles /> {generateReportMutation.isPending ? 'Đang tạo...' : 'Tạo báo cáo AI'}
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-5">
            {analyticsQuery.isLoading ? (
              <div className="grid gap-3 sm:grid-cols-4">
                {[1, 2, 3, 4].map((item) => <div key={item} className="h-24 animate-pulse rounded-2xl bg-cream-dark" />)}
              </div>
            ) : analyticsQuery.isError ? (
              <div role="alert" className="flex items-center justify-between rounded-xl bg-rust/10 p-4 text-sm text-rust-dark">
                <span>Không thể tải báo cáo đánh giá.</span>
                <Button variant="outline" size="sm" onClick={() => analyticsQuery.refetch()}><RefreshCw /> Thử lại</Button>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-2xl border border-coffee/10 bg-coffee px-5 py-4 text-cream">
                  <p className="text-xs font-semibold text-cream/70">Tổng đánh giá</p>
                  <p className="mt-2 text-3xl font-black tabular-nums">{analytics?.total || 0}</p>
                  <p className="mt-1 text-[11px] text-cream/60">Trong khoảng đã chọn</p>
                </div>
                {Object.entries(RATING_META).map(([key, meta]) => {
                  const Icon = meta.icon;
                  const percentage = analytics?.percentages?.[key] || 0;
                  return (
                    <div key={key} className="rounded-2xl border border-cream-border bg-white p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-coffee-light">{meta.label}</span>
                        <Icon className="h-5 w-5 text-coffee" />
                      </div>
                      <div className="mt-2 flex items-end justify-between gap-3">
                        <span className="text-2xl font-black text-coffee">{percentage}%</span>
                        <span className="text-xs text-coffee-light">{analytics?.counts?.[key] || 0} lượt</span>
                      </div>
                      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-cream-dark">
                        <div className={`h-full rounded-full ${meta.barClass}`} style={{ width: `${percentage}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            
            {analytics?.aiReport && (
              <div className="mt-4 rounded-2xl border border-terracotta/20 bg-terracotta/5 p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-terracotta" />
                    <h4 className="font-bold text-coffee">Kết luận từ AI</h4>
                  </div>
                  {analytics.aiReportMeta && (
                    <span className="text-xs font-semibold text-coffee-light">
                      Đã phân tích {analytics.aiReportMeta.sampleSize}/{analytics.aiReportMeta.sampleLimit} nhận xét mới nhất
                    </span>
                  )}
                </div>
                <p className="text-sm font-semibold text-coffee mb-4">{analytics.aiReport.summary}</p>
                <div className="grid gap-4 md:grid-cols-2 text-sm">
                  <div>
                    <strong className="text-sage-dark block mb-2">Điểm mạnh:</strong>
                    <ul className="list-disc pl-5 text-coffee-light space-y-1">
                      {analytics.aiReport.strengths?.map((s, i) => <li key={i}>{s}</li>)}
                    </ul>
                  </div>
                  <div>
                    <strong className="text-rust block mb-2">Điểm yếu:</strong>
                    <ul className="list-disc pl-5 text-coffee-light space-y-1">
                      {analytics.aiReport.weaknesses?.map((w, i) => <li key={i}>{w}</li>)}
                    </ul>
                  </div>
                </div>
                <div className="mt-4 pt-4 border-t border-terracotta/10">
                  <strong className="text-terracotta block mb-1">Đề xuất:</strong>
                  <p className="text-sm text-coffee-light">{analytics.aiReport.recommendation}</p>
                </div>
              </div>
            )}
            {(generateReportMutation.isError || (
              generateReportMutation.isSuccess && analytics?.aiReportError
            )) && (
              <div role="alert" className="mt-4 rounded-2xl border border-rust/20 bg-rust/10 p-4 text-sm font-semibold text-rust-dark">
                Không thể tạo báo cáo AI lúc này. Thống kê vẫn được giữ nguyên.
              </div>
            )}
            {generateReportMutation.isSuccess
              && !analytics?.aiReportError
              && !analytics?.aiReport
              && analytics?.aiReportMeta?.sampleSize === 0 && (
                <div className="mt-4 rounded-2xl border border-amber/25 bg-amber/10 p-4 text-sm font-semibold text-coffee">
                  Không có nhận xét bằng chữ trong khoảng đã chọn để AI phân tích.
                </div>
              )}
          </CardContent>
        </Card>
      </section>

      <section aria-labelledby="review-list-title" className="space-y-4">
        <Card className="rounded-2xl border-cream-border bg-cream-card shadow-sm">
          <CardContent className="space-y-4 p-5">
            <div className="flex items-center gap-2">
              <MessageSquareHeart className="h-5 w-5 text-terracotta" />
              <h3 id="review-list-title" className="font-bold text-coffee">Danh sách đánh giá</h3>
            </div>
            <div className="grid gap-3 md:grid-cols-4">
              <div className="space-y-1">
                <label htmlFor="review-rating-filter" className="text-xs font-bold text-coffee-light">Mức đánh giá</label>
                <select
                  id="review-rating-filter"
                  value={rating}
                  onChange={(event) => setRating(event.target.value)}
                  className="h-9 w-full rounded-lg border border-cream-border bg-white px-3 text-sm text-coffee outline-none focus:ring-2 focus:ring-coffee/20"
                >
                  <option value="ALL">Tất cả mức</option>
                  <option value="SATISFIED">Hài lòng</option>
                  <option value="NEUTRAL">Bình thường</option>
                  <option value="UNSATISFIED">Chưa hài lòng</option>
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="review-start-date" className="text-xs font-bold text-coffee-light">Từ ngày</label>
                <Input id="review-start-date" type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} className="bg-white" />
              </div>
              <div className="space-y-1">
                <label htmlFor="review-end-date" className="text-xs font-bold text-coffee-light">Đến ngày</label>
                <Input id="review-end-date" type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} className="bg-white" />
              </div>
              <div className="flex items-end gap-2">
                <Button type="button" onClick={applyListFilters} className="flex-1 bg-coffee font-bold text-cream hover:bg-coffee-light">
                  <CalendarDays /> Áp dụng
                </Button>
                <Button type="button" variant="outline" onClick={clearListFilters} aria-label="Xóa bộ lọc">
                  <RefreshCw />
                </Button>
              </div>
            </div>
            {filterError && <p role="alert" className="text-xs font-semibold text-rust">{filterError}</p>}
          </CardContent>
        </Card>

        <Card className="overflow-hidden rounded-2xl border-cream-border bg-cream-card shadow-sm">
          {reviewsQuery.isLoading ? (
            <div className="space-y-3 p-5">
              {[1, 2, 3].map((item) => <div key={item} className="h-16 animate-pulse rounded-xl bg-cream-dark" />)}
            </div>
          ) : reviewsQuery.isError ? (
            <div role="alert" className="flex flex-col items-center gap-3 p-10 text-center text-rust-dark">
              <p className="font-semibold">Không thể tải danh sách đánh giá.</p>
              <Button variant="outline" onClick={() => reviewsQuery.refetch()}><RefreshCw /> Thử lại</Button>
            </div>
          ) : reviews.length === 0 ? (
            <div className="p-12 text-center">
              <MessageSquareHeart className="mx-auto h-10 w-10 text-coffee-light/30" />
              <p className="mt-3 font-bold text-coffee">Chưa có đánh giá phù hợp</p>
              <p className="mt-1 text-sm text-coffee-light">Thử thay đổi khoảng ngày hoặc mức đánh giá.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-cream-dark/60">
                  <TableRow>
                    <TableHead>Đơn hàng / Khách</TableHead>
                    <TableHead>Đánh giá</TableHead>
                    <TableHead className="min-w-64">Nhận xét</TableHead>
                    <TableHead>Thời gian</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reviews.map((review) => {
                    const meta = RATING_META[review.rating] || RATING_META.NEUTRAL;
                    return (
                      <TableRow key={review.id} className="hover:bg-cream/60">
                        <TableCell>
                          <p className="font-mono text-sm font-bold text-rust">#{review.order?.orderCode || review.orderId}</p>
                          <p className="mt-1 text-xs font-semibold text-coffee">{review.customer?.name || `User #${review.customerId}`}</p>
                          <p className="text-[11px] text-coffee-light">{review.customer?.email}</p>
                        </TableCell>
                        <TableCell><Badge variant="outline" className={meta.className}>{meta.label}</Badge></TableCell>
                        <TableCell className="whitespace-normal text-sm text-coffee-light">{review.comment || 'Không có nhận xét'}</TableCell>
                        <TableCell className="text-xs text-coffee-light">{formatDateTime(review.createdAt)}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}

          <div className="flex flex-col gap-3 border-t border-cream-border bg-cream/50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-coffee-light">
              Tổng {pagination.total} đánh giá · Trang {pagination.page}/{Math.max(pagination.totalPages, 1)}
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={pagination.page <= 1}
                onClick={() => changePage(pagination.page - 1)}
              >
                <ChevronLeft /> Trước
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => changePage(pagination.page + 1)}
              >
                Sau <ChevronRight />
              </Button>
            </div>
          </div>
        </Card>
      </section>
    </div>
  );
}