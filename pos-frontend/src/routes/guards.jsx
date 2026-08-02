import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore.js';
import { resolveUnauthorizedRedirect } from '../auth/unauthorizedRedirect.js';

export function ProtectedRoute() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

export function CustomerProtectedRoute() {
  const location = useLocation();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  if (!isAuthenticated) {
    const redirect = resolveUnauthorizedRedirect({
      pathname: location.pathname,
      search: location.search,
    });
    return <Navigate to={redirect} replace />;
  }

  return <Outlet />;
}

export function RoleGuard({ allowedRoles }) {
  const user = useAuthStore((state) => state.user);

  // Extract roles array from user object
  const userRoles = user?.roles || [];

  // Check if at least one user role is allowed
  const hasAccess = allowedRoles.some((role) => userRoles.includes(role));

  if (!hasAccess) {
    // If not allowed, redirect to role-specific home page or 403
    if (userRoles.includes('ADMIN')) {
      return <Navigate to="/dashboard" replace />;
    } else if (userRoles.includes('STAFF')) {
      return <Navigate to="/pos/tables" replace />;
    }
    return <Navigate to="/menu" replace />;
  }

  return <Outlet />;
}
