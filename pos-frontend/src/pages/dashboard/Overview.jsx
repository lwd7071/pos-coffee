import React, { useState } from 'react';
import { 
  useDashboardOverview, 
  useDashboardRevenue, 
  useDashboardTopProducts 
} from '../../hooks/useDashboard.js';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '../../components/ui/card.jsx';
import { Button } from '../../components/ui/button.jsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table.jsx';
import { Badge } from '../../components/ui/badge.jsx';
import { 
  TrendingUp, 
  TrendingDown, 
  Coins, 
  Coffee, 
  BarChart3, 
  Layers
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';

export default function Overview() {
  const [period, setPeriod] = useState('daily');

  // Compute dates for revenue stats
  const getPeriodRange = (selectedPeriod) => {
    const today = new Date();
    const end = today.toISOString().split('T')[0];
    let start;
    
    if (selectedPeriod === 'daily') {
      const d = new Date();
      d.setDate(today.getDate() - 30);
      start = d.toISOString().split('T')[0];
    } else if (selectedPeriod === 'weekly') {
      const d = new Date();
      d.setDate(today.getDate() - 90); // ~12 weeks
      start = d.toISOString().split('T')[0];
    } else { // monthly
      const d = new Date();
      d.setFullYear(today.getFullYear() - 1); // 12 months
      start = d.toISOString().split('T')[0];
    }
    return { startDate: start, endDate: end, period: selectedPeriod };
  };

  const revenueParams = getPeriodRange(period);

  // Default range for top products over the last 30 days
  const todayStr = new Date().toISOString().split('T')[0];
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const thirtyDaysAgoStr = thirtyDaysAgo.toISOString().split('T')[0];

  const topProductsParams = {
    startDate: thirtyDaysAgoStr,
    endDate: todayStr,
    limit: 5
  };

  // Queries
  const { data: overview, isLoading: isOverviewLoading, error: overviewError } = useDashboardOverview();
  const { data: revenueData, isLoading: isRevenueLoading } = useDashboardRevenue(revenueParams);
  const { data: topProducts, isLoading: isProductsLoading } = useDashboardTopProducts(topProductsParams);

  // Currency Formatter
  const formatCurrency = (value) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value || 0);
  };

  // Custom Tooltip for Recharts
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-cream-card border border-cream-border p-3 rounded-lg shadow-md font-sans text-xs">
          <p className="font-bold text-coffee mb-2">{label}</p>
          {payload.map((entry, idx) => (
            <div key={idx} className="flex justify-between gap-4 py-0.5">
              <span className="text-coffee-light">{entry.name}:</span>
              <span className="text-terracotta font-bold">{formatCurrency(entry.value)}</span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  if (isOverviewLoading) {
    return (
      <div className="flex h-[60vh] items-center justify-center font-sans">
        <span className="text-coffee font-medium animate-pulse">Đang tải dữ liệu tổng quan...</span>
      </div>
    );
  }

  if (overviewError) {
    return (
      <div className="flex h-[60vh] items-center justify-center font-sans text-rust">
        Lỗi kết nối hoặc tải dữ liệu tổng quan. Vui lòng thử lại sau.
      </div>
    );
  }

  const { revenue, expense, profit, orders, occupiedTables, lowStockCount } = overview || {
    revenue: 0,
    expense: 0,
    profit: 0,
    orders: { PENDING: 0, PROCESSING: 0, COMPLETED: 0, CANCELLED: 0 },
    occupiedTables: 0,
    lowStockCount: 0
  };

  const totalOrdersToday = orders.PENDING + orders.PROCESSING + orders.COMPLETED + orders.CANCELLED;

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="border-b border-cream-border pb-4">
        <h2 className="text-2xl font-bold text-coffee font-sans">Tổng quan báo cáo</h2>
        <p className="text-sm text-coffee-light font-sans mt-1">
          Báo cáo doanh số và vận hành của quán hôm nay
        </p>
      </div>

      {/* 4 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Revenue */}
        <Card className="bg-cream-card border-cream-border font-sans rounded-xl shadow-sm">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-coffee-light">Doanh thu hôm nay</span>
              <h3 className="text-xl font-bold text-terracotta">
                {formatCurrency(revenue)}
              </h3>
            </div>
            <div className="h-10 w-10 bg-terracotta/10 rounded-full flex items-center justify-center text-terracotta">
              <TrendingUp className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        {/* Card 2: Expense */}
        <Card className="bg-cream-card border-cream-border font-sans rounded-xl shadow-sm">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-coffee-light">Chi phí hôm nay</span>
              <h3 className="text-xl font-bold text-terracotta">
                {formatCurrency(expense)}
              </h3>
            </div>
            <div className="h-10 w-10 bg-rust/10 rounded-full flex items-center justify-center text-rust">
              <TrendingDown className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        {/* Card 3: Profit */}
        <Card className="bg-cream-card border-cream-border font-sans rounded-xl shadow-sm">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-coffee-light">Lợi nhuận hôm nay</span>
              <h3 className="text-xl font-bold text-terracotta">
                {formatCurrency(profit)}
              </h3>
            </div>
            <div className="h-10 w-10 bg-sage/20 rounded-full flex items-center justify-center text-coffee">
              <Coins className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        {/* Card 4: Operations */}
        <Card className="bg-cream-card border-cream-border font-sans rounded-xl shadow-sm">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="space-y-1 w-full">
              <div className="flex justify-between items-center pr-2">
                <span className="text-xs font-semibold text-coffee-light">Vận hành hôm nay</span>
                {lowStockCount > 0 && (
                  <Badge className="bg-rust hover:bg-rust text-[10px] text-cream px-1.5 py-0">
                    Kho thấp
                  </Badge>
                )}
              </div>
              <div className="flex flex-col text-xs text-coffee font-medium mt-1 gap-0.5">
                <div>Bàn có khách: <span className="font-bold text-coffee">{occupiedTables} bàn</span></div>
                <div>Đơn hàng: <span className="font-bold text-coffee">{orders.COMPLETED} / {totalOrdersToday} hoàn thành</span></div>
              </div>
            </div>
            <div className="h-10 w-10 bg-amber/10 rounded-full flex items-center justify-center text-amber">
              <Coffee className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left/Center: Revenue Area Chart */}
        <Card className="lg:col-span-2 bg-cream-card border-cream-border font-sans rounded-xl shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-4 border-b border-cream-border/30">
            <div>
              <CardTitle className="text-base font-bold text-coffee flex items-center">
                <BarChart3 className="h-4 w-4 mr-2 text-terracotta" /> Biểu đồ doanh thu
              </CardTitle>
              <CardDescription className="text-xs text-coffee-light mt-1">
                Doanh thu và chi phí qua các kỳ thống kê
              </CardDescription>
            </div>
            
            {/* Period Switcher */}
            <div className="flex bg-cream border border-cream-border p-1 rounded-lg gap-1">
              <Button
                variant={period === 'daily' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setPeriod('daily')}
                className={`h-7 text-xs px-2.5 font-bold ${
                  period === 'daily' 
                    ? 'bg-coffee hover:bg-coffee-light text-cream' 
                    : 'text-coffee-light hover:text-coffee'
                }`}
              >
                Ngày
              </Button>
              <Button
                variant={period === 'weekly' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setPeriod('weekly')}
                className={`h-7 text-xs px-2.5 font-bold ${
                  period === 'weekly' 
                    ? 'bg-coffee hover:bg-coffee-light text-cream' 
                    : 'text-coffee-light hover:text-coffee'
                }`}
              >
                Tuần
              </Button>
              <Button
                variant={period === 'monthly' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setPeriod('monthly')}
                className={`h-7 text-xs px-2.5 font-bold ${
                  period === 'monthly' 
                    ? 'bg-coffee hover:bg-coffee-light text-cream' 
                    : 'text-coffee-light hover:text-coffee'
                }`}
              >
                Tháng
              </Button>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            {isRevenueLoading ? (
              <div className="flex h-72 items-center justify-center text-coffee-light">
                Đang tải dữ liệu biểu đồ...
              </div>
            ) : !revenueData || revenueData.length === 0 ? (
              <div className="flex h-72 items-center justify-center text-coffee-light">
                Chưa có dữ liệu giao dịch trong kỳ này.
              </div>
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={revenueData}
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#E07A5F" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#E07A5F" stopOpacity={0.0}/>
                      </linearGradient>
                      <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8D99AE" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#8D99AE" stopOpacity={0.0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                    <XAxis 
                      dataKey="label" 
                      tick={{ fill: '#6B7280', fontSize: 10 }}
                      axisLine={{ stroke: '#E5E7EB' }}
                      tickLine={false}
                    />
                    <YAxis 
                      tick={{ fill: '#6B7280', fontSize: 10 }}
                      axisLine={{ stroke: '#E5E7EB' }}
                      tickLine={false}
                      tickFormatter={(value) => `${value / 1000}k`}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Area 
                      type="monotone" 
                      dataKey="revenue" 
                      name="Doanh thu"
                      stroke="#E07A5F" 
                      strokeWidth={2}
                      fillOpacity={1} 
                      fill="url(#colorRevenue)" 
                    />
                    <Area 
                      type="monotone" 
                      dataKey="expense" 
                      name="Chi phí"
                      stroke="#8D99AE" 
                      strokeWidth={1.5}
                      fillOpacity={1} 
                      fill="url(#colorExpense)" 
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right: Top Selling Products */}
        <Card className="bg-cream-card border-cream-border font-sans rounded-xl shadow-sm">
          <CardHeader className="pb-3 border-b border-cream-border/30">
            <CardTitle className="text-base font-bold text-coffee flex items-center">
              <Layers className="h-4 w-4 mr-2 text-terracotta" /> Top sản phẩm bán chạy
            </CardTitle>
            <CardDescription className="text-xs text-coffee-light mt-1">
              Sản phẩm có lượng bán tốt nhất 30 ngày qua
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {isProductsLoading ? (
              <div className="flex h-64 items-center justify-center text-coffee-light text-sm">
                Đang tải sản phẩm bán chạy...
              </div>
            ) : !topProducts || topProducts.length === 0 ? (
              <div className="flex h-64 items-center justify-center text-coffee-light text-sm">
                Không có dữ liệu bán hàng.
              </div>
            ) : (
              <Table>
                <TableHeader className="bg-cream-border/10">
                  <TableRow className="border-cream-border hover:bg-transparent">
                    <TableHead className="text-coffee font-bold text-xs py-2.5">Sản phẩm</TableHead>
                    <TableHead className="text-coffee font-bold text-xs text-center py-2.5">SL bán</TableHead>
                    <TableHead className="text-coffee font-bold text-xs text-right py-2.5">Doanh thu</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {topProducts.map((item, index) => (
                    <TableRow key={item.productId || index} className="border-cream-border hover:bg-cream/10">
                      <TableCell className="py-2.5">
                        <div className="flex items-center gap-2">
                          {item.imageUrl ? (
                            <img 
                              src={item.imageUrl} 
                              alt={item.name} 
                              className="h-7 w-7 rounded-md object-cover border border-cream-border"
                              onError={(e) => { e.target.style.display = 'none'; }}
                            />
                          ) : (
                            <div className="h-7 w-7 bg-coffee/10 rounded-md flex items-center justify-center text-[10px] text-coffee font-bold">
                              {item.name?.charAt(0)}
                            </div>
                          )}
                          <span className="text-xs font-semibold text-coffee line-clamp-1">{item.name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-center text-xs font-bold text-coffee py-2.5">
                        {item.quantity}
                      </TableCell>
                      <TableCell className="text-right text-xs text-terracotta font-bold py-2.5">
                        {formatCurrency(item.totalRevenue)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
