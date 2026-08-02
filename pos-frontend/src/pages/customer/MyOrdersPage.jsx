import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ClipboardList, ArrowRight, Clock, Coffee, MessageSquareHeart } from 'lucide-react';
import { orderApi } from '../../api/orderApi.js';
import StatusBadge, { ORDER_STATUS_CONFIG } from '../../components/common/StatusBadge.jsx';
import { Button } from '../../components/ui/button.jsx';
import { Badge } from '../../components/ui/badge.jsx';
import { getFulfillmentLabel } from '../../domain/orderFulfillment.js';
import CustomerQueryError from '../../components/customer/CustomerQueryError.jsx';
import ReviewModal from './ReviewModal.jsx';

const STATUS_TABS = [
  { id: 'ALL', label: 'Tất Cả' },
  ...Object.entries(ORDER_STATUS_CONFIG).map(([id, { label }]) => ({ id, label })),
];
const REVIEW_RATING_CONFIG = {
  SATISFIED: { label: 'Hài lòng', className: 'border-sage/30 bg-sage/15 text-sage-dark' },
  NEUTRAL: { label: 'Bình thường', className: 'border-amber/30 bg-amber/15 text-amber-dark' },
  UNSATISFIED: { label: 'Chưa hài lòng', className: 'border-rust/25 bg-rust/10 text-rust-dark' },
};

export default function MyOrdersPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('ALL');
  const [reviewOrder, setReviewOrder] = useState(null);

  const {
    data: orderResponse,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['customer-orders', activeTab],
    queryFn: () =>
      orderApi.getOrders({
        ...(activeTab !== 'ALL' && { status: activeTab }),
        limit: 50,
      }),
  });

  const orders = orderResponse?.data || [];

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-serif text-coffee">Đơn Hàng Của Tôi</h1>
          <p className="text-sm text-coffee-light">Theo dõi tiến trình và lịch sử tất cả các đơn hàng bạn đã đặt</p>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-2 border-b border-amber-900/10 no-scrollbar">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all shrink-0 ${
              activeTab === tab.id
                ? 'bg-rust text-white shadow-sm'
                : 'bg-white text-coffee hover:bg-cream-dark border border-amber-900/10'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Orders List */}
      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-32 bg-white rounded-2xl border border-amber-900/10 animate-pulse" />
          ))}
        </div>
      ) : isError ? (
        <CustomerQueryError
          error={error}
          onRetry={() => refetch()}
          title="Không thể tải lịch sử đơn hàng"
        />
      ) : orders.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border border-amber-900/10 space-y-4">
          <ClipboardList className="w-12 h-12 text-coffee-light/30 mx-auto" />
          <div className="space-y-1">
            <h3 className="text-base font-bold text-coffee">Chưa Có Đơn Hàng Nào</h3>
            <p className="text-sm text-coffee-light">Bạn chưa có đơn hàng nào ở trạng thái này.</p>
          </div>
          <Button onClick={() => navigate('/menu')} className="bg-rust text-white">
            Đặt Hàng Ngay
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const firstItem = order.orderItems?.[0];
            const itemCount = order.orderItems?.length || 0;

            return (
              <div
                key={order.id}
                role="button"
                tabIndex={0}
                aria-label={`Xem đơn hàng ${order.orderCode}`}
                onClick={() => navigate(`/my-orders/${order.id}`)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    navigate(`/my-orders/${order.id}`);
                  }
                }}
                className="bg-white rounded-2xl p-5 border border-amber-900/10 shadow-xs hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rust transition-all cursor-pointer space-y-4 group"
              >
                {/* Header line */}
                <div className="flex items-center justify-between border-b border-amber-900/5 pb-3">
                  <div className="flex items-center space-x-3">
                    <span className="font-bold font-mono text-rust text-base group-hover:underline">
                      #{order.orderCode}
                    </span>
                    <span className="text-xs text-coffee-light flex items-center">
                      <Clock className="w-3.5 h-3.5 mr-1" />
                      {new Date(order.createdAt).toLocaleString('vi-VN')}
                    </span>
                  </div>

                  <StatusBadge status={order.status} />
                </div>

                {/* Items summary */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-cream-dark flex items-center justify-center text-coffee-light shrink-0">
                      <Coffee className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-coffee">
                        {firstItem?.product?.name || 'Sản phẩm'} {itemCount > 1 && `và ${itemCount - 1} món khác`}
                      </p>
                      <span className="text-xs text-coffee-light block">
                        Hình thức: {getFulfillmentLabel(order)}
                      </span>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-xs text-coffee-light block">Tổng tiền</span>
                    <span className="text-base font-bold text-rust">
                      {Number(order.total).toLocaleString('vi-VN')}đ
                    </span>
                  </div>
                </div>

                {/* Review state and detail action */}
                <div className="flex items-center justify-between gap-3 pt-2">
                  <div>
                    {order.status === 'COMPLETED' && !order.review && (
                      <Button
                        type="button"
                        size="sm"
                        onClick={(event) => {
                          event.stopPropagation();
                          setReviewOrder(order);
                        }}
                        onKeyDown={(event) => event.stopPropagation()}
                        className="border border-rust/15 bg-rust/10 font-bold text-rust hover:bg-rust hover:text-white"
                      >
                        <MessageSquareHeart />
                        Đánh giá
                      </Button>
                    )}
                    {order.review && (
                      <Badge
                        variant="outline"
                        className={REVIEW_RATING_CONFIG[order.review.rating]?.className}
                      >
                        Đã đánh giá · {REVIEW_RATING_CONFIG[order.review.rating]?.label || order.review.rating}
                      </Badge>
                    )}
                  </div>
                  <span className="flex items-center text-xs font-semibold text-rust transition-transform group-hover:translate-x-1">
                    Xem chi tiết tiến trình <ArrowRight className="ml-1 h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ReviewModal
        open={Boolean(reviewOrder)}
        order={reviewOrder}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setReviewOrder(null);
        }}
      />
    </div>
  );
}
