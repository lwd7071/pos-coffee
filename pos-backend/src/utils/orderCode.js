// src/utils/orderCode.js

// Generate mã đơn hàng: ORD-20260707-001
export const generateOrderCode = () => {
    const date = new Date();
    const dateStr = date.toISOString().slice(0, 10).replace(/-/g, ''); // 20260707
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0'); // 001

    return `ORD-${dateStr}-${random}`;
};