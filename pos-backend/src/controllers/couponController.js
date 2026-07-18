import * as couponService from '../services/couponService.js';
import { successResponse, errorResponse } from '../utils/response.js';
import { HTTP_STATUS } from '../utils/constants.js';

/**
 * Lấy danh sách toàn bộ mã giảm giá
 */
export const getCoupons = async (req, res) => {
    try {
        const coupons = await couponService.getCoupons();
        return successResponse(res, coupons, 'Lấy danh sách mã giảm giá thành công.');
    } catch (error) {
        console.error('Lỗi getCoupons controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi lấy danh sách mã giảm giá.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Tạo mã giảm giá mới
 */
export const createCoupon = async (req, res) => {
    try {
        const coupon = await couponService.createCoupon(req.body);
        return successResponse(res, coupon, 'Tạo mã giảm giá mới thành công.', HTTP_STATUS.CREATED);
    } catch (error) {
        console.error('Lỗi createCoupon controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi tạo mã giảm giá.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Cập nhật thông tin mã giảm giá
 */
export const updateCoupon = async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
            return errorResponse(res, 'ID mã giảm giá không hợp lệ.', HTTP_STATUS.BAD_REQUEST);
        }

        const coupon = await couponService.updateCoupon(id, req.body);
        return successResponse(res, coupon, 'Cập nhật thông tin mã giảm giá thành công.');
    } catch (error) {
        console.error('Lỗi updateCoupon controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi cập nhật mã giảm giá.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Xóa mã giảm giá
 */
export const deleteCoupon = async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
            return errorResponse(res, 'ID mã giảm giá không hợp lệ.', HTTP_STATUS.BAD_REQUEST);
        }

        const result = await couponService.deleteCoupon(id);
        return successResponse(res, result, 'Xóa mã giảm giá thành công.');
    } catch (error) {
        console.error('Lỗi deleteCoupon controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi xóa mã giảm giá.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Xác thực mã giảm giá và tính toán số tiền giảm
 */
export const validateCoupon = async (req, res) => {
    try {
        const { code, orderSubtotal, customerId } = req.body;
        
        let userId = req.user.id;
        // Nếu là ADMIN hoặc STAFF thì mới được dùng customerId do họ truyền lên (khi tạo đơn tại quầy cho khách)
        const isStaffOrAdmin = req.user.roles.some(role => ['ADMIN', 'STAFF'].includes(role));
        if (customerId && isStaffOrAdmin) {
            userId = customerId;
        }

        const result = await couponService.validateCoupon(code, userId, orderSubtotal);
        return successResponse(res, result, 'Mã giảm giá hợp lệ.');
    } catch (error) {
        console.error('Lỗi validateCoupon controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi xác thực mã giảm giá.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};
