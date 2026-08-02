// src/utils/constants.js

// HTTP Status Codes
export const HTTP_STATUS = {
    OK: 200,
    CREATED: 201,
    BAD_REQUEST: 400,
    UNAUTHORIZED: 401,
    FORBIDDEN: 403,
    NOT_FOUND: 404,
    CONFLICT: 409,
    INTERNAL_SERVER_ERROR: 500,
};

// Vai trò người dùng trong hệ thống (Roles)
// - ADMIN: Quản trị viên toàn quyền hệ thống (toàn bộ CRUD master data và báo cáo)
// - STAFF: Nhân viên thu ngân/phục vụ tại quán (tạo/xử lý đơn hàng, đổi trạng thái bàn, nhập kho)
// - USER: Khách hàng mua hàng trực tuyến (tự đăng ký công khai, chỉ xem/quản lý đơn của chính mình)
export const ROLES = {
    ADMIN: 'ADMIN',
    STAFF: 'STAFF',
    USER: 'USER',
};

// Order Status
export const ORDER_STATUS = {
    PENDING: 'PENDING',
    PROCESSING: 'PROCESSING',
    COMPLETED: 'COMPLETED',
    CANCELLED: 'CANCELLED',
};

// Payment Method
export const PAYMENT_METHOD = {
    CASH: 'CASH',
    BANKING: 'BANKING',
    MOMO: 'MOMO',
    VNPAY: 'VNPAY',
};

// Payment Status
export const PAYMENT_STATUS = {
    PENDING: 'PENDING',
    COMPLETED: 'COMPLETED',
    FAILED: 'FAILED',
};

// Table Status
export const TABLE_STATUS = {
    AVAILABLE: 'AVAILABLE',
    OCCUPIED: 'OCCUPIED',
};

// Order Type
export const ORDER_TYPE = {
    IN_STORE: 'IN_STORE',
    ONLINE: 'ONLINE',
};

// Product Status
export const PRODUCT_STATUS = {
    ACTIVE: 'ACTIVE',
    OUT_OF_STOCK: 'OUT_OF_STOCK',
    DISCONTINUED: 'DISCONTINUED',
};

// User Status
export const USER_STATUS = {
    ACTIVE: 'ACTIVE',
    INACTIVE: 'INACTIVE',
};

// Coupon Discount Type
export const COUPON_DISCOUNT_TYPE = {
    PERCENTAGE: 'PERCENTAGE',
    FIXED: 'FIXED',
};

// Pagination defaults
export const PAGINATION = {
    DEFAULT_PAGE: 1,
    DEFAULT_LIMIT: 10,
    MAX_LIMIT: 100,
};