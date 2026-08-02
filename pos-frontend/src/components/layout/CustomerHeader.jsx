import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ShoppingBag, LogOut, Coffee, MapPin, ClipboardList, ShieldCheck, Menu, X } from 'lucide-react';
import { useAuthStore } from '../../stores/authStore.js';
import { useCustomerCartStore } from '../../stores/customerCartStore.js';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu.jsx';
import { Button } from '../ui/button.jsx';
import { authApi } from '../../api/authApi.js';

export default function CustomerHeader() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const totalCartCount = useCustomerCartStore((state) => state.getTotalCount());
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } finally {
      logout();
      navigate('/menu');
    }
  };

  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/');
  const isStaffOrAdmin = user?.roles?.some((r) => ['ADMIN', 'STAFF'].includes(r));

  return (
    <header className="sticky top-0 z-40 w-full border-b border-amber-900/10 bg-cream/90 backdrop-blur-md transition-all shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <Link to="/menu" className="flex items-center space-x-3 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-coffee to-rust flex items-center justify-center text-cream shadow-md group-hover:scale-105 transition-transform duration-200">
            <Coffee className="w-5 h-5" />
          </div>
          <div>
            <span className="text-lg sm:text-xl font-bold font-serif tracking-wide text-coffee">Coffee POS</span>
            <span className="hidden sm:inline-block ml-2 text-xs font-semibold px-2 py-0.5 rounded-full bg-rust/10 text-rust">
              Online Order
            </span>
          </div>
        </Link>

        {/* Navigation Links */}
        <nav className="hidden md:flex items-center space-x-8">
          <Link
            to="/menu"
            className={`text-sm font-medium transition-colors hover:text-rust ${
              isActive('/menu') ? 'text-rust font-semibold border-b-2 border-rust pb-1' : 'text-coffee-light'
            }`}
          >
            Thực Đơn
          </Link>
          {user && (
            <>
              <Link
                to="/my-orders"
                className={`text-sm font-medium transition-colors hover:text-rust ${
                  isActive('/my-orders') ? 'text-rust font-semibold border-b-2 border-rust pb-1' : 'text-coffee-light'
                }`}
              >
                Đơn Hàng Của Tôi
              </Link>

              <Link
                to="/my-addresses"
                className={`text-sm font-medium transition-colors hover:text-rust ${
                  isActive('/my-addresses') ? 'text-rust font-semibold border-b-2 border-rust pb-1' : 'text-coffee-light'
                }`}
              >
                Sổ Địa Chỉ
              </Link>
            </>
          )}
        </nav>

        {/* Right Action Controls */}
        <div className="flex items-center space-x-2 sm:space-x-4">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={isMobileNavOpen ? 'Đóng điều hướng khách hàng' : 'Mở điều hướng khách hàng'}
            aria-expanded={isMobileNavOpen}
            onClick={() => setIsMobileNavOpen(open => !open)}
            className="md:hidden text-coffee"
          >
            {isMobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </Button>

          {/* Cart Icon Button */}
          <Link to="/cart" aria-label="Giỏ hàng" className="relative p-2 text-coffee hover:text-rust transition-colors">
            <div className="p-2.5 rounded-full bg-cream-dark/60 hover:bg-amber-100/80 transition-colors">
              <ShoppingBag className="w-5 h-5" />
            </div>
            {totalCartCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-rust text-[11px] font-bold text-white shadow-sm">
                {totalCartCount > 99 ? '99+' : totalCartCount}
              </span>
            )}
          </Link>

          {/* User Profile / Auth State */}
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="flex items-center space-x-2 p-1.5 hover:bg-cream-dark rounded-full">
                  <div className="w-8 h-8 rounded-full bg-coffee text-cream flex items-center justify-center font-bold text-sm">
                    {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                  </div>
                  <span className="hidden sm:inline-block text-sm font-semibold text-coffee truncate max-w-[120px]">
                    {user.name}
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 bg-cream border-amber-900/10 shadow-lg">
                <DropdownMenuLabel>
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium text-coffee leading-none">{user.name}</p>
                    <p className="text-xs text-coffee-light truncate">{user.email}</p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-amber-900/10" />

                {isStaffOrAdmin && (
                  <>
                    <DropdownMenuItem onClick={() => navigate('/dashboard')} className="cursor-pointer text-rust">
                      <ShieldCheck className="w-4 h-4 mr-2" />
                      Trang Quản Trị POS
                    </DropdownMenuItem>
                    <DropdownMenuSeparator className="bg-amber-900/10" />
                  </>
                )}

                <DropdownMenuItem onClick={() => navigate('/my-orders')} className="cursor-pointer">
                  <ClipboardList className="w-4 h-4 mr-2" />
                  Đơn hàng của tôi
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/my-addresses')} className="cursor-pointer">
                  <MapPin className="w-4 h-4 mr-2" />
                  Sổ địa chỉ giao hàng
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-amber-900/10" />
                <DropdownMenuItem onClick={handleLogout} className="cursor-pointer text-red-600 focus:text-red-600">
                  <LogOut className="w-4 h-4 mr-2" />
                  Đăng xuất
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="flex items-center space-x-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/customer/login')}
                className="text-coffee hover:text-rust hover:bg-cream-dark"
              >
                Đăng nhập
              </Button>
              <Button
                size="sm"
                onClick={() => navigate('/customer/register')}
                className="bg-rust hover:bg-rust-dark text-white font-medium shadow-sm"
              >
                Đăng ký
              </Button>
            </div>
          )}
        </div>
      </div>
      {isMobileNavOpen && (
        <nav
          aria-label="Điều hướng khách hàng trên thiết bị di động"
          className="md:hidden px-4 pb-4 flex flex-col gap-2 border-t border-amber-900/10 pt-3 bg-cream"
        >
          <Link
            to="/menu"
            aria-label="Thực Đơn - di động"
            onClick={() => setIsMobileNavOpen(false)}
            className={`rounded-lg px-3 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rust ${
              isActive('/menu') ? 'bg-cream-dark text-coffee' : 'text-coffee-light'
            }`}
          >
            Thực Đơn
          </Link>
          {user && (
            <>
              <Link
                to="/my-orders"
                aria-label="Đơn Hàng Của Tôi - di động"
                onClick={() => setIsMobileNavOpen(false)}
                className={`rounded-lg px-3 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rust ${
                  isActive('/my-orders') ? 'bg-cream-dark text-coffee' : 'text-coffee-light'
                }`}
              >
                Đơn Hàng Của Tôi
              </Link>
              <Link
                to="/my-addresses"
                aria-label="Sổ Địa Chỉ - di động"
                onClick={() => setIsMobileNavOpen(false)}
                className={`rounded-lg px-3 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rust ${
                  isActive('/my-addresses') ? 'bg-cream-dark text-coffee' : 'text-coffee-light'
                }`}
              >
                Sổ Địa Chỉ
              </Link>
            </>
          )}
        </nav>
      )}
    </header>
  );
}
