import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useOrder, useUpdateOrderStatus } from '../../hooks/useOrders.js';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx';
import PrintReceipt from '../../components/common/PrintReceipt.jsx';
import { getOrderLocationLabel, getOrderServiceLabel } from '../../domain/orderFulfillment.js';
import { getPaymentMethodMeta } from '../../domain/paymentMethods.js';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card.jsx';
import { Button } from '../../components/ui/button.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table.jsx';
import { toast } from 'sonner';
import { formatApiError } from '../../lib/utils.js';
import { ArrowLeft, Clock, User, Coffee, Receipt, Printer, AlertTriangle } from 'lucide-react';

export default function OrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const orderId = parseInt(id);

  // Fetch single order details
  const { data: order, isLoading, error } = useOrder(orderId);

  // Update order status mutation hook
  const updateStatusMutation = useUpdateOrderStatus();

  // Dialog State
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [nextStatus, setNextStatus] = useState(null);

  // Allowed transitions based on backend rules:
  // PENDING -> PROCESSING, COMPLETED, CANCELLED
  // PROCESSING -> COMPLETED, CANCELLED
  const getNextStatuses = (currentStatus) => {
    switch (currentStatus) {
      case 'PENDING':
        return [
          { status: 'PROCESSING', label: 'Đang chế biến', variant: 'bg-coffee text-cream' },
          { status: 'COMPLETED', label: 'Hoàn thành', variant: 'bg-sage text-sage-dark hover:bg-sage/80' },
          { status: 'CANCELLED', label: 'Hủy đơn', variant: 'bg-rust text-white hover:bg-rust/80' },
        ];
      case 'PROCESSING':
        return [
          { status: 'COMPLETED', label: 'Hoàn thành', variant: 'bg-sage text-sage-dark hover:bg-sage/80' },
          { status: 'CANCELLED', label: 'Hủy đơn', variant: 'bg-rust text-white hover:bg-rust/80' },
        ];
      default:
        return [];
    }
  };

  const handleStatusChangeClick = (status) => {
    setNextStatus(status);
    setConfirmOpen(true);
  };

  const handleConfirmStatusChange = async () => {
    try {
      await updateStatusMutation.mutateAsync({ id: orderId, status: nextStatus });
      toast.success('Cập nhật trạng thái đơn hàng thành công!');
      setConfirmOpen(false);
    } catch (err) {
      console.error(err);
      toast.error(formatApiError(err, 'Lỗi cập nhật trạng thái đơn hàng.'));
    }
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);
  };

  const formatDateTime = (dateStr) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleString('vi-VN');
  };

  const getPaymentMethodLabel = method => getPaymentMethodMeta(method).label;

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <span className="text-coffee font-sans font-medium animate-pulse">Đang tải chi tiết đơn hàng...</span>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="flex h-[50vh] items-center justify-center text-center p-4">
        <div>
          <p className="text-rust font-sans font-medium mb-3">Lỗi tải dữ liệu hoặc đơn hàng không tồn tại.</p>
          <Button onClick={() => navigate('/orders')} className="bg-coffee hover:bg-coffee-light text-cream font-bold text-xs">
            Quay lại danh sách
          </Button>
        </div>
      </div>
    );
  }

  // Get status transition label
  const getNextStatusLabel = (statusKey) => {
    switch (statusKey) {
      case 'PROCESSING': return 'Đang chế biến';
      case 'COMPLETED': return 'Hoàn thành';
      case 'CANCELLED': return 'Đã hủy';
      default: return statusKey;
    }
  };

  return (
    <div className="space-y-6">
      {/* Back button and title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-cream-border pb-4 gap-4">
        <div className="flex items-center space-x-3">
          <Button
            variant="outline"
            onClick={() => navigate('/orders')}
            className="h-9 w-9 border-cream-border text-coffee hover:bg-cream-border/20 p-0 rounded-lg"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h2 className="text-2xl font-bold text-coffee font-sans flex items-center gap-2">
              Đơn hàng #{order.orderCode || order.id}
              <StatusBadge status={order.status} />
            </h2>
            <p className="text-xs text-coffee-light font-sans mt-0.5">
              Thời gian tạo: {formatDateTime(order.createdAt)}
            </p>
          </div>
        </div>

        {/* Action button: Print Receipt */}
        {order.status === 'COMPLETED' && (
          <Button
            onClick={() => window.print()}
            variant="outline"
            className="border-cream-border text-coffee hover:bg-cream-border/20 font-semibold text-xs rounded-lg"
          >
            <Printer className="h-4 w-4 mr-1.5" />
            In lại hóa đơn
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 font-sans">
        {/* Left Column: Order Items */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="bg-cream-card border-cream-border rounded-xl shadow-sm overflow-hidden">
            <CardHeader className="bg-cream-border/10 border-b border-cream-border py-4">
              <CardTitle className="text-sm font-bold text-coffee flex items-center">
                <Receipt className="h-4 w-4 mr-1.5" /> Chi tiết món đã gọi
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-cream-border hover:bg-transparent">
                    <TableHead className="text-coffee font-bold">Món ăn</TableHead>
                    <TableHead className="text-coffee font-bold text-center">Đơn giá</TableHead>
                    <TableHead className="text-coffee font-bold text-center col-span-1">Số lượng</TableHead>
                    <TableHead className="text-coffee font-bold text-right">Thành tiền</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {order.orderItems && order.orderItems.map((item) => (
                    <TableRow key={item.id} className="border-cream-border hover:bg-cream/5">
                      <TableCell className="font-medium text-coffee">
                        {item.product?.name || `Sản phẩm #${item.productId}`}
                        {item.notes && (
                          <div className="text-[10px] text-rust italic font-normal mt-0.5">
                            Ghi chú: {item.notes}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-center text-coffee-light">
                        {formatCurrency(item.unitPrice)}
                      </TableCell>
                      <TableCell className="text-center text-coffee font-semibold">
                        {item.quantity}
                      </TableCell>
                      <TableCell className="text-right text-terracotta font-bold">
                        {formatCurrency(item.unitPrice * item.quantity)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {/* Subtotal calculation */}
              <div className="p-5 border-t border-cream-border space-y-2 text-sm text-coffee-light max-w-md ml-auto text-right">
                <div className="flex justify-between">
                  <span>Tạm tính:</span>
                  <span className="font-semibold text-coffee">{formatCurrency(order.subtotal)}</span>
                </div>
                {order.discountAmount > 0 && (
                  <div className="flex justify-between text-rust">
                    <span>Mã giảm giá (Coupon):</span>
                    <span>-{formatCurrency(order.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-bold text-coffee pt-2 border-t border-dashed border-cream-border">
                  <span>Tổng tiền:</span>
                  <span className="text-terracotta">{formatCurrency(order.total)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Action block for status transition */}
          {getNextStatuses(order.status).length > 0 && (
            <Card className="bg-cream-card border-cream-border rounded-xl shadow-sm">
              <CardContent className="p-5">
                <h4 className="text-sm font-bold text-coffee mb-3 flex items-center">
                  <AlertTriangle className="h-4 w-4 mr-1.5 text-amber" /> Cập nhật trạng thái đơn hàng
                </h4>
                <div className="flex flex-wrap gap-2">
                  {getNextStatuses(order.status).map((transition) => (
                    <Button
                      key={transition.status}
                      onClick={() => handleStatusChangeClick(transition.status)}
                      className={`text-xs font-bold px-5 py-2 rounded-lg ${transition.variant}`}
                    >
                      {transition.label}
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Column: Order Info and History */}
        <div className="space-y-6">
          {/* Serve info */}
          <Card className="bg-cream-card border-cream-border rounded-xl shadow-sm">
            <CardHeader className="border-b border-cream-border py-3">
              <CardTitle className="text-xs font-bold text-coffee uppercase tracking-wider">
                Thông tin phục vụ
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-3 text-xs">
              <div className="flex justify-between">
                <span className="text-coffee-light flex items-center"><Coffee className="h-3.5 w-3.5 mr-1" /> Bàn ăn:</span>
                <span className="font-bold text-coffee">
                  {getOrderLocationLabel(order)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-coffee-light">Kiểu phục vụ:</span>
                <span className="font-semibold text-coffee">
                  {getOrderServiceLabel(order)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-coffee-light flex items-center"><User className="h-3.5 w-3.5 mr-1" /> Nhân viên tạo:</span>
                <span className="font-semibold text-coffee">
                  {order.staff?.name || `Nhân viên #${order.staffId}`}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Payment info */}
          <Card className="bg-cream-card border-cream-border rounded-xl shadow-sm">
            <CardHeader className="border-b border-cream-border py-3">
              <CardTitle className="text-xs font-bold text-coffee uppercase tracking-wider">
                Thông tin thanh toán
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-3 text-xs">
              {order.payments && order.payments.length > 0 ? (
                order.payments.map((p, idx) => (
                  <div key={idx} className="space-y-2 border-b border-dashed border-cream-border/50 pb-2 last:border-b-0 last:pb-0">
                    <div className="flex justify-between">
                      <span className="text-coffee-light">Phương thức:</span>
                      <span className="font-bold text-coffee">
                        {getPaymentMethodLabel(p.method)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-coffee-light">Số tiền:</span>
                      <span className="font-semibold text-coffee">{formatCurrency(p.amount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-coffee-light">Trạng thái:</span>
                      <StatusBadge status={p.status} />
                    </div>
                    {p.paidAt && (
                      <div className="flex justify-between">
                        <span className="text-coffee-light">Thời gian:</span>
                        <span className="text-coffee-light">{formatDateTime(p.paidAt)}</span>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="text-center py-2 text-coffee-light">
                  Chưa có thông tin thanh toán.
                </div>
              )}
            </CardContent>
          </Card>

          {/* Order history */}
          <Card className="bg-cream-card border-cream-border rounded-xl shadow-sm">
            <CardHeader className="border-b border-cream-border py-3">
              <CardTitle className="text-xs font-bold text-coffee uppercase tracking-wider flex items-center">
                <Clock className="h-3.5 w-3.5 mr-1" /> Lịch sử đơn hàng
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              <div className="relative border-l border-cream-border pl-4 space-y-4">
                {order.orderStatusHistory && order.orderStatusHistory.map((history, idx) => (
                  <div key={idx} className="relative text-xs">
                    {/* Bullet marker */}
                    <div className="absolute -left-[20.5px] top-1 bg-cream border border-cream-border rounded-full h-2 w-2" />
                    <p className="font-bold text-coffee">
                      {history.oldStatus ? `${history.oldStatus} ➔` : 'Khởi tạo ➔'} {history.newStatus}
                    </p>
                    <p className="text-[10px] text-coffee-light mt-0.5">
                      {formatDateTime(history.createdAt)}
                    </p>
                    {history.user && (
                      <p className="text-[10px] text-coffee-light italic">
                        Bởi: {history.user.name}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Hidden K80 print component */}
      {order.status === 'COMPLETED' && (
        <PrintReceipt
          order={{
            id: order.id,
            createdAt: order.createdAt,
            tableName: order.table?.tableName,
            tableId: order.tableId,
            orderType: order.orderType,
            fulfillmentType: order.fulfillmentType,
            staffName: order.staff?.name,
            items: order.orderItems?.map(item => ({
              name: item.product?.name,
              price: item.unitPrice,
              quantity: item.quantity,
              notes: item.notes
            })),
            subtotal: order.subtotal,
            discountAmount: order.discountAmount,
            total: order.total,
            payment: order.payments?.[0]
          }}
        />
      )}

      {/* Confirm dialog */}
      <ConfirmDialog
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmStatusChange}
        loading={updateStatusMutation.isPending}
        title="Cập nhật trạng thái đơn hàng"
        description={`Bạn có chắc chắn muốn chuyển đổi trạng thái của đơn hàng này sang "${getNextStatusLabel(nextStatus)}" không?`}
      />
    </div>
  );
}
