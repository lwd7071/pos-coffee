import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Coffee, Mail, Lock, User, Phone } from 'lucide-react';
import { toast } from 'sonner';
import { formatApiError } from '../../lib/utils.js';
import { authApi } from '../../api/authApi.js';
import { useAuthStore } from '../../stores/authStore.js';
import { Button } from '../../components/ui/button.jsx';

export default function CustomerRegister() {
  const navigate = useNavigate();
  const login = useAuthStore((state) => state.login);

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
  });
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.password || !form.phone) {
      toast.error('Vui lòng điền đầy đủ tất cả các trường.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await authApi.register(form);
      if (res.success) {
        toast.success('Đăng ký tài khoản khách hàng thành công! Đang tự động đăng nhập...');
        // Auto login after register
        const loginRes = await authApi.login({ email: form.email, password: form.password });
        if (loginRes.success && loginRes.data) {
          login({ user: loginRes.data.user, token: loginRes.data.accessToken });
          navigate('/menu');
        } else {
          navigate('/customer/login');
        }
      } else {
        toast.error(res.message || 'Đăng ký thất bại.');
      }
    } catch (err) {
      toast.error(formatApiError(err, 'Không thể đăng ký tài khoản. Vui lòng kiểm tra lại.'));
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
          <h1 className="text-2xl font-bold font-serif text-coffee">Đăng Ký Tài Khoản</h1>
          <p className="text-xs text-coffee-light">Tạo tài khoản mới để nhận ưu đãi và trải nghiệm mua hàng online</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-coffee">Họ và tên</label>
            <div className="relative">
              <User className="w-4 h-4 text-coffee-light/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Nguyễn Văn A"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full text-sm pl-10 pr-4 py-2.5 rounded-xl bg-cream-dark/40 border border-amber-900/15 focus:outline-none focus:ring-2 focus:ring-rust/30 text-coffee"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-coffee">Địa chỉ Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-coffee-light/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                placeholder="nhapemail@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full text-sm pl-10 pr-4 py-2.5 rounded-xl bg-cream-dark/40 border border-amber-900/15 focus:outline-none focus:ring-2 focus:ring-rust/30 text-coffee"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-coffee">Số điện thoại</label>
            <div className="relative">
              <Phone className="w-4 h-4 text-coffee-light/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="0901234567"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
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
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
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
            {isLoading ? 'Đang Tạo Tài Khoản...' : 'Tạo Tài Khoản Ngay'}
          </Button>
        </form>

        <div className="text-center border-t border-amber-900/10 pt-4 text-xs text-coffee-light">
          Đã có tài khoản?{' '}
          <Link to="/customer/login" className="font-bold text-rust hover:underline">
            Đăng nhập ngay
          </Link>
        </div>
      </div>
    </div>
  );
}
