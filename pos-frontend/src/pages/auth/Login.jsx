import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from 'sonner';
import { formatApiError } from '../../lib/utils.js';
import { authApi } from '../../api/authApi.js';
import { useAuthStore } from '../../stores/authStore.js';
import { Button } from '../../components/ui/button.jsx';
import { Input } from '../../components/ui/input.jsx';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../../components/ui/card.jsx';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '../../components/ui/form.jsx';

// Validate schema using Zod
const loginSchema = z.object({
  email: z.string().email('Email không đúng định dạng.').min(1, 'Email không được để trống.'),
  password: z.string().min(1, 'Mật khẩu không được để trống.'),
});

export default function Login() {
  const navigate = useNavigate();
  const loginStore = useAuthStore((state) => state.login);
  const [loading, setLoading] = useState(false);

  const form = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (values) => {
    setLoading(true);
    try {
      const response = await authApi.login(values);
      // Backend response format: { success: true, data: { user: {...}, accessToken: "..." } }
      // axiosClient returns response.data directly because of interceptor: return response.data;
      // Wait, let's verify if response or response.data is returned.
      // In axiosClient: return response.data;
      // Since response.data is returned, let's see. If the backend returns { success: true, data: { user, accessToken } },
      // response will be { success: true, data: { user, accessToken } } (since response.data was that object).
      // So we access response.data.user and response.data.accessToken.
      
      const { user, accessToken } = response.data;
      
      const isAdmin = user.roles && user.roles.includes('ADMIN');
      const isStaff = user.roles && user.roles.includes('STAFF');

      if (!isAdmin && !isStaff) {
        toast.error('Tài khoản không có quyền truy cập.');
        return;
      }

      // Log in to Zustand store
      loginStore({ user, token: accessToken });
      toast.success('Đăng nhập thành công!');

      // Redirect based on role
      if (isAdmin) {
        navigate('/dashboard');
      } else if (isStaff) {
        navigate('/pos/tables');
      }
    } catch (error) {
      console.error(error);
      const msg = formatApiError(error, 'Email hoặc mật khẩu không chính xác.');
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-cream p-4">
      <Card className="w-full max-w-md bg-cream-card border-cream-border shadow-md rounded-xl">
        <CardHeader className="space-y-1 text-center">
          <CardTitle className="text-2xl font-bold text-coffee font-sans">ĐĂNG NHẬP HỆ THỐNG</CardTitle>
          <CardDescription className="text-coffee-light font-sans">
            Dành cho Admin & Nhân viên cửa hàng
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-coffee font-sans font-medium">Email</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="admin@pos.com"
                        type="email"
                        className="border-cream-border focus:border-coffee focus:ring-coffee"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="text-rust" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-coffee font-sans font-medium">Mật khẩu</FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        placeholder="••••••••"
                        className="border-cream-border focus:border-coffee focus:ring-coffee"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="text-rust" />
                  </FormItem>
                )}
              />
              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-coffee hover:bg-coffee-light text-cream font-sans font-medium py-2 rounded-lg transition-colors mt-2"
              >
                {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
              </Button>
            </form>
          </Form>
        </CardContent>
        <CardFooter className="text-center text-xs text-coffee-light justify-center">
          POS System © 2026
        </CardFooter>
      </Card>
    </div>
  );
}
