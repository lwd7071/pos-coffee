import React from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore.js';
const Login = React.lazy(() => import('../pages/auth/Login.jsx'));
const Overview = React.lazy(() => import('../pages/dashboard/Overview.jsx'));
const TableGrid = React.lazy(() => import('../pages/pos/TableGrid.jsx'));
const POSScreen = React.lazy(() => import('../pages/pos/POSScreen.jsx'));
const OrderList = React.lazy(() => import('../pages/orders/OrderList.jsx'));
const OrderDetail = React.lazy(() => import('../pages/orders/OrderDetail.jsx'));
const CategoryList = React.lazy(() => import('../pages/categories/CategoryList.jsx'));
const ProductList = React.lazy(() => import('../pages/products/ProductList.jsx'));
const ProductForm = React.lazy(() => import('../pages/products/ProductForm.jsx'));
const CouponList = React.lazy(() => import('../pages/coupons/CouponList.jsx'));
const UserList = React.lazy(() => import('../pages/users/UserList.jsx'));
const PaymentAccountList = React.lazy(() => import('../pages/payment-accounts/PaymentAccountList.jsx'));
const TableList = React.lazy(() => import('../pages/tables/TableList.jsx'));
const IngredientList = React.lazy(() => import('../pages/ingredients/IngredientList.jsx'));
const StockImport = React.lazy(() => import('../pages/stock/StockImport.jsx'));
const StockAdjustment = React.lazy(() => import('../pages/stock/StockAdjustment.jsx'));
const CashTransactionList = React.lazy(() => import('../pages/cash/CashTransactionList.jsx'));
const ReviewManagementPage = React.lazy(() => import('../pages/reviews/ReviewManagementPage.jsx'));
const AppLayout = React.lazy(() => import('../components/layout/AppLayout.jsx'));

// Customer route group
const CustomerLayout = React.lazy(() => import('../components/layout/CustomerLayout.jsx'));
const MenuList = React.lazy(() => import('../pages/customer/MenuList.jsx'));
const CartPage = React.lazy(() => import('../pages/customer/CartPage.jsx'));
const CheckoutPage = React.lazy(() => import('../pages/customer/CheckoutPage.jsx'));
const OrderSuccessPage = React.lazy(() => import('../pages/customer/OrderSuccessPage.jsx'));
const MyOrdersPage = React.lazy(() => import('../pages/customer/MyOrdersPage.jsx'));
const MyOrderDetailPage = React.lazy(() => import('../pages/customer/MyOrderDetailPage.jsx'));
const MyAddressesPage = React.lazy(() => import('../pages/customer/MyAddressesPage.jsx'));
const CustomerLogin = React.lazy(() => import('../pages/customer/CustomerLogin.jsx'));
const CustomerRegister = React.lazy(() => import('../pages/customer/CustomerRegister.jsx'));

import { CustomerProtectedRoute, ProtectedRoute, RoleGuard } from './guards.jsx';

// Index redirector based on user role
function IndexRedirect() {
  const user = useAuthStore((state) => state.user);
  if (!user) {
    return <Navigate to="/menu" replace />;
  }
  if (user.roles?.includes('ADMIN')) {
    return <Navigate to="/dashboard" replace />;
  }
  if (user.roles?.includes('STAFF')) {
    return <Navigate to="/pos/tables" replace />;
  }
  return <Navigate to="/menu" replace />;
}

// Simple Forbidden 403 Page component
function ForbiddenPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] text-center font-sans space-y-4">
      <h1 className="text-6xl font-bold text-rust">403</h1>
      <h2 className="text-xl font-semibold text-coffee">Không có quyền truy cập</h2>
      <p className="text-sm text-coffee-light">Bạn không có quyền truy cập vào chức năng này.</p>
      <IndexRedirect />
    </div>
  );
}

// Simple NotFound 404 Page component
function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] text-center font-sans space-y-4">
      <h1 className="text-6xl font-bold text-coffee">404</h1>
      <h2 className="text-xl font-semibold text-coffee-light">Không tìm thấy trang</h2>
      <p className="text-sm text-coffee-light">Đường dẫn bạn yêu cầu không tồn tại.</p>
    </div>
  );
}

export const router = createBrowserRouter([
  // Public Customer Section (Layout wrapper)
  {
    element: <CustomerLayout />,
    children: [
      {
        path: '/menu',
        element: <MenuList />,
      },
      {
        path: '/cart',
        element: <CartPage />,
      },
      {
        path: '/customer/login',
        element: <CustomerLogin />,
      },
      {
        path: '/customer/register',
        element: <CustomerRegister />,
      },
      // Protected Customer Routes
      {
        element: <CustomerProtectedRoute />,
        children: [
          {
            path: '/checkout',
            element: <CheckoutPage />,
          },
          {
            path: '/order-success/:id',
            element: <OrderSuccessPage />,
          },
          {
            path: '/my-orders',
            element: <MyOrdersPage />,
          },
          {
            path: '/my-orders/:id',
            element: <MyOrderDetailPage />,
          },
          {
            path: '/my-addresses',
            element: <MyAddressesPage />,
          },
        ],
      },
    ],
  },

  // Staff / Admin Login Route
  {
    path: '/login',
    element: <Login />,
  },

  // Authenticated Admin / Staff Section
  {
    path: '/',
    element: <ProtectedRoute />,
    children: [
      {
        path: '',
        element: <IndexRedirect />,
      },
      {
        path: '403',
        element: <ForbiddenPage />,
      },
      {
        element: <AppLayout />,
        children: [
          // Common routes for ADMIN and STAFF
          {
            element: <RoleGuard allowedRoles={['ADMIN', 'STAFF']} />,
            children: [
              {
                path: 'pos/tables',
                element: <TableGrid />,
              },
              {
                path: 'pos/order/:tableId',
                element: <POSScreen />,
              },
              {
                path: 'orders',
                element: <OrderList />,
              },
              {
                path: 'orders/:id',
                element: <OrderDetail />,
              },
            ],
          },
          // Admin-only routes
          {
            element: <RoleGuard allowedRoles={['ADMIN']} />,
            children: [
              {
                path: 'dashboard',
                element: <Overview />,
              },
              {
                path: 'products',
                element: <ProductList />,
              },
              {
                path: 'products/new',
                element: <ProductForm />,
              },
              {
                path: 'products/edit/:id',
                element: <ProductForm />,
              },
              {
                path: 'categories',
                element: <CategoryList />,
              },
              {
                path: 'coupons',
                element: <CouponList />,
              },
              {
                path: 'users',
                element: <UserList />,
              },
              {
                path: 'payment-accounts',
                element: <PaymentAccountList />,
              },
              {
                path: 'tables',
                element: <TableList />,
              },
              {
                path: 'ingredients',
                element: <IngredientList />,
              },
              {
                path: 'stock/import',
                element: <StockImport />,
              },
              {
                path: 'stock/adjustment',
                element: <StockAdjustment />,
              },
              {
                path: 'cash',
                element: <CashTransactionList />,
              },
              {
                path: 'reviews',
                element: <ReviewManagementPage />,
              },
            ],
          },
        ],
      },
    ],
  },

  // Catch all (404)
  {
    path: '*',
    element: <NotFoundPage />,
  },
]);
