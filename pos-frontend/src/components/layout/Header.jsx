import React from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, User } from 'lucide-react';
import { useAuthStore } from '../../stores/authStore.js';
import { Button } from '../ui/button.jsx';
import { toast } from 'sonner';
import { authApi } from '../../api/authApi.js';

export default function Header() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } finally {
      logout();
      toast.success('Đăng xuất thành công.');
      navigate('/login');
    }
  };

  return (
    <header className="h-16 bg-cream-card border-b border-cream-border px-6 flex items-center justify-between">
      {/* Page Context Description (Placeholder / Status indicator) */}
      <div className="flex items-center gap-2">
        <span className="h-2 w-2 rounded-full bg-sage animate-pulse"></span>
        <span className="text-xs text-coffee-light font-sans font-medium">Hệ thống đang hoạt động</span>
      </div>

      {/* User Actions */}
      <div className="flex items-center gap-4">
        {/* User profile info */}
        <div className="flex items-center gap-2 text-coffee font-sans">
          <div className="h-8 w-8 rounded-full bg-cream border border-cream-border flex items-center justify-center">
            <User className="h-4 w-4 text-coffee" />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-semibold leading-none">{user?.name || 'Người dùng'}</span>
            <span className="text-[10px] text-coffee-light">{user?.email}</span>
          </div>
        </div>

        {/* Logout button */}
        <Button
          onClick={handleLogout}
          variant="outline"
          size="sm"
          className="border-cream-border text-coffee hover:bg-rust hover:text-white hover:border-rust gap-2 transition-colors duration-200"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline font-sans font-medium">Đăng xuất</span>
        </Button>
      </div>
    </header>
  );
}
