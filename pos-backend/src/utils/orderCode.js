import { randomBytes } from 'crypto';

/**
 * Sinh mã đơn hàng duy nhất: ORD-20260707-A3F8B2
 * Sử dụng crypto random 6 ký tự hex (16^6 = 16,777,216 giá trị / ngày)
 * để giảm thiểu tối đa xác suất va chạm.
 */
export const generateOrderCode = () => {
    const date = new Date();
    const dateStr = date.toISOString().slice(0, 10).replace(/-/g, ''); // 20260707
    const random = randomBytes(3).toString('hex').toUpperCase(); // 6 hex chars = A3F8B2

    return `ORD-${dateStr}-${random}`;
};