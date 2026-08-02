import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useOrders } from '../../hooks/useOrders.js';
import { getOrderLocationLabel, getOrderServiceLabel } from '../../domain/orderFulfillment.js';
import { getPaymentMethodMeta } from '../../domain/paymentMethods.js';
import { useSocketStore } from '../../stores/socketStore.js';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { Card, CardContent } from '../../components/ui/card.jsx';
import { Button } from '../../components/ui/button.jsx';
import { Input } from '../../components/ui/input.jsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table.jsx';
import { toast } from 'sonner';
import { Search, Eye, FilterX, Calendar } from 'lucide-react';

export default function OrderList() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const socket = useSocketStore((state) => state.socket);

  // Filter States
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [orderType, setOrderType] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Active query filters state
  const [activeFilters, setActiveFilters] = useState({
    search: '',
    status: '',
    orderType: '',
    startDate: '',
    endDate: '',
  });

  // Apply filters trigger
  const handleApplyFilters = () => {
    setActiveFilters({
      search: search.trim(),
      status: status === 'ALL' ? '' : status,
      orderType: orderType === 'ALL' ? '' : orderType,
      startDate,
      endDate,
    });
  };

  // Clear filters
  const handleClearFilters = () => {
    setSearch('');
    setStatus('ALL');
    setOrderType('ALL');
    setStartDate('');
    setEndDate('');
    setActiveFilters({
      search: '',
      status: '',
      orderType: '',
      startDate: '',
      endDate: '',
    });
  };

  // Fetch orders with react-query
  const { data: orders, isLoading, error } = useOrders(activeFilters);

  // Listen to realtime socket for new orders
  useEffect(() => {
    if (!socket) return;

    socket.on('order:new', (newOrder) => {
      toast.success(`Có đơn hàng mới: #${newOrder.orderCode || newOrder.id}!`, {
        action: {
          label: 'Xem chi tiết',
          onClick: () => navigate(`/orders/${newOrder.id}`),
        },
      });
      // Invalidate orders list
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    });

    return () => {
      socket.off('order:new');
    };
  }, [socket, queryClient, navigate]);

  // Format currency
  const formatCurrency = (value) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);
  };

  // Format date time
  const formatDateTime = (dateStr) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleString('vi-VN');
  };

  return (
    <div className="space-y-6">
      {/* Title block */}
      <div className="border-b border-cream-border pb-4 flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-coffee font-sans">Quản lý Đơn hàng</h2>
          <p className="text-sm text-coffee-light font-sans mt-1">Danh sách đơn hàng của hệ thống</p>
        </div>
      </div>

      {/* Filter panel */}
      <Card className="bg-cream-card border-cream-border font-sans rounded-xl shadow-sm">
        <CardContent className="p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {/* Search Input */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-coffee-light">Mã đơn hàng</label>
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-coffee-light" />
                <Input
                  placeholder="Tìm mã đơn hàng..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 bg-white border-cream-border text-coffee"
                />
              </div>
            </div>

            {/* Status Select */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-coffee-light">Trạng thái</label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger className="bg-white border-cream-border text-coffee">
                  <SelectValue placeholder="Chọn trạng thái" />
                </SelectTrigger>
                <SelectContent className="bg-cream-card border-cream-border text-coffee">
                  <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
                  <SelectItem value="PENDING">Chờ thanh toán</SelectItem>
                  <SelectItem value="PROCESSING">Đang chế biến</SelectItem>
                  <SelectItem value="COMPLETED">Hoàn thành</SelectItem>
                  <SelectItem value="CANCELLED">Đã hủy</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* OrderType Select */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-coffee-light">Kiểu phục vụ</label>
              <Select value={orderType} onValueChange={setOrderType}>
                <SelectTrigger className="bg-white border-cream-border text-coffee">
                  <SelectValue placeholder="Chọn kiểu phục vụ" />
                </SelectTrigger>
                <SelectContent className="bg-cream-card border-cream-border text-coffee">
                  <SelectItem value="ALL">Tất cả kiểu</SelectItem>
                  <SelectItem value="IN_STORE">Ăn tại quán</SelectItem>
                  <SelectItem value="DELIVERY">Mang đi / Giao hàng</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Start Date */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-coffee-light flex items-center">
                <Calendar className="h-3.5 w-3.5 mr-1" /> Từ ngày
              </label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="bg-white border-cream-border text-coffee"
              />
            </div>

            {/* End Date */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-coffee-light flex items-center">
                <Calendar className="h-3.5 w-3.5 mr-1" /> Đến ngày
              </label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-white border-cream-border text-coffee"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={handleClearFilters}
              className="border-cream-border text-coffee hover:bg-cream-border/20 font-bold text-xs"
            >
              <FilterX className="h-4 w-4 mr-1.5" /> Xóa bộ lọc
            </Button>
            <Button
              onClick={handleApplyFilters}
              className="bg-coffee hover:bg-coffee-light text-cream font-bold text-xs px-6"
            >
              Áp dụng lọc
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Orders Table */}
      <Card className="bg-cream-card border-cream-border font-sans rounded-xl shadow-sm overflow-hidden">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex h-44 items-center justify-center">
              <span className="text-coffee font-medium animate-pulse">Đang tải danh sách đơn hàng...</span>
            </div>
          ) : error ? (
            <div className="flex h-44 items-center justify-center text-rust font-medium">
              Lỗi tải danh sách đơn hàng. Vui lòng thử lại.
            </div>
          ) : !orders || orders.length === 0 ? (
            <div className="flex h-44 items-center justify-center text-coffee-light">
              Không có đơn hàng nào khớp với bộ lọc.
            </div>
          ) : (
            <Table>
              <TableHeader className="bg-cream-border/20">
                <TableRow className="border-cream-border hover:bg-transparent">
                  <TableHead className="text-coffee font-bold">Mã Đơn</TableHead>
                  <TableHead className="text-coffee font-bold">Bàn</TableHead>
                  <TableHead className="text-coffee font-bold">Loại đơn</TableHead>
                  <TableHead className="text-coffee font-bold">Thời gian</TableHead>
                  <TableHead className="text-coffee font-bold">{'Thanh to\u00e1n'}</TableHead>
                  <TableHead className="text-coffee font-bold text-right">Tổng tiền</TableHead>
                  <TableHead className="text-coffee font-bold text-center">Trạng thái</TableHead>
                  <TableHead className="text-coffee font-bold text-center">Hành động</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((order) => (
                  <TableRow key={order.id} className="border-cream-border hover:bg-cream/10">
                    <TableCell className="font-semibold text-coffee">#{order.orderCode || order.id}</TableCell>
                    <TableCell className="text-coffee font-medium">
                      {getOrderLocationLabel(order)}
                    </TableCell>
                    <TableCell className="text-coffee-light">
                      {getOrderServiceLabel(order)}
                    </TableCell>
                    <TableCell className="text-coffee-light">{formatDateTime(order.createdAt)}</TableCell>
                    <TableCell className="text-coffee-light">{getPaymentMethodMeta(order.payments?.[0]?.method).shortLabel}</TableCell>
                    <TableCell className="text-right text-terracotta font-bold">
                      {formatCurrency(order.total)}
                    </TableCell>
                    <TableCell className="text-center">
                      <StatusBadge status={order.status} />
                    </TableCell>
                    <TableCell className="text-center">
                      <Button
                        size="icon"
                        variant="outline"
                        onClick={() => navigate(`/orders/${order.id}`)}
                        className="h-8 w-8 border-cream-border text-coffee hover:bg-cream-border/20"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
