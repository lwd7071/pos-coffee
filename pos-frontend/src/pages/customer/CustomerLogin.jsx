import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Coffee, Mail, Lock } from 'lucide-react';
import { toast } from 'sonner';
import { formatApiError } from '../../lib/utils.js';
import { authApi } from '../../api/authApi.js';
import { useAuthStore } from '../../stores/authStore.js';
import { Button } from '../../components/ui/button.jsx';

export default function CustomerLogin() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '/menu';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const login = useAuthStore((state) => state.login);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error('Vui lòng điền đầy đủ email và mật khẩu.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await authApi.login({ email, password });
      if (res.success && res.data) {
        const { user, accessToken } = res.data;
        login({ user, token: accessToken });
        toast.success(`Chào mừng ${user.name} đã quay trở lại!`);
        navigate(redirect, { replace: true });
      } else {
        toast.error(res.message || 'Đăng nhập thất bại.');
      }
    } catch (err) {
      toast.error(formatApiError(err, 'Email hoặc mật khẩu không chính xác.'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-12 px-4">
      <div className="bg-white rounded-3xl p-8 border border-amber-900/10 shadow-xl space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-coffee to-rust text-cream flex items-center justify-center mx-auto shadow-md">
            <Coffee className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold font-serif text-coffee">Đăng Nhập Khách Hàng</h1>
          <p className="text-xs text-coffee-light">Đăng nhập để đặt đồ uống và quản lý đơn hàng cá nhân</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-coffee">Địa chỉ Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-coffee-light/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                placeholder="nhapemail@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full text-sm pl-10 pr-4 py-2.5 rounded-xl bg-cream-dark/40 border border-amber-900/15 focus:outline-none focus:ring-2 focus:ring-rust/30 text-coffee"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-coffee">Mật khẩu</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-coffee-light/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full text-sm pl-10 pr-4 py-2.5 rounded-xl bg-cream-dark/40 border border-amber-900/15 focus:outline-none focus:ring-2 focus:ring-rust/30 text-coffee"
                required
              />
            </div>
          </div>

          <Button
            type="submit"
            disabled={isLoading}
            className="w-full bg-rust hover:bg-rust-dark text-white font-bold py-3 rounded-xl shadow-md transition-all mt-2"
          >
            {isLoading ? 'Đang Đăng Nhập...' : 'Đăng Nhập Ngay'}
          </Button>
        </form>

        <div className="text-center border-t border-amber-900/10 pt-4 text-xs text-coffee-light">
          Chưa có tài khoản?{' '}
          <Link to="/customer/register" className="font-bold text-rust hover:underline">
            Đăng ký ngay
          </Link>
        </div>
      </div>
    </div>
  );
}
