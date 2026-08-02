import React from 'react';
import { Button } from '../ui/button.jsx';

export default function CustomerQueryError({
  error,
  onRetry,
  title = 'Không thể tải dữ liệu',
}) {
  const message = error?.response?.data?.message ||
    'Vui lòng kiểm tra kết nối và thử lại.';

  return (
    <div
      role="alert"
      className="text-center py-16 bg-white rounded-3xl border border-red-200 space-y-4"
    >
      <h3 className="text-lg font-semibold text-coffee">{title}</h3>
      <p className="text-sm text-coffee-light">{message}</p>
      <Button type="button" onClick={onRetry} className="bg-rust text-white">
        Thử tải lại
      </Button>
    </div>
  );
}
