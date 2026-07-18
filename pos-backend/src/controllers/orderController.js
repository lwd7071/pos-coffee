import * as orderService from '../services/orderService.js';
import { successResponse, errorResponse, paginatedResponse } from '../utils/response.js';
import { HTTP_STATUS } from '../utils/constants.js';

/**
 * Lấy danh sách đơn hàng
 */
export const getOrders = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        const filters = {
            status: req.query.status || null,
            orderType: req.query.orderType || null,
            search: req.query.search || null,
            startDate: req.query.startDate || null,
            endDate: req.query.endDate || null
        };

        const { orders, total } = await orderService.getOrders(filters, { skip, limit });
        
        const totalPages = Math.ceil(total / limit);
        const pagination = {
            page,
            limit,
            total,
            totalPages
        };

        return paginatedResponse(res, orders, pagination, 'Lấy danh sách đơn hàng thành công.');
    } catch (error) {
        console.error('Lỗi getOrders controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi lấy danh sách đơn hàng.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Lấy chi tiết đơn hàng
 */
export const getOrderById = async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
            return errorResponse(res, 'ID đơn hàng không hợp lệ.', HTTP_STATUS.BAD_REQUEST);
        }

        const order = await orderService.getOrderById(id, req.user.id, req.user.roles);
        return successResponse(res, order, 'Lấy chi tiết đơn hàng thành công.');
    } catch (error) {
        console.error('Lỗi getOrderById controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi lấy chi tiết đơn hàng.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Tạo đơn hàng mới
 */
export const createOrder = async (req, res) => {
    try {
        const order = await orderService.createOrder(req.user, req.body);
        return successResponse(res, order, 'Tạo đơn hàng mới thành công.', HTTP_STATUS.CREATED);
    } catch (error) {
        console.error('Lỗi createOrder controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi tạo đơn hàng.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Cập nhật trạng thái đơn hàng
 */
export const updateOrderStatus = async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
            return errorResponse(res, 'ID đơn hàng không hợp lệ.', HTTP_STATUS.BAD_REQUEST);
        }

        const { status } = req.body;
        const order = await orderService.updateOrderStatus(id, status, req.user.id);
        return successResponse(res, order, `Cập nhật trạng thái đơn sang ${status} thành công.`);
    } catch (error) {
        console.error('Lỗi updateOrderStatus controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi cập nhật trạng thái đơn hàng.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Xem lịch sử trạng thái đơn hàng
 */
export const getOrderStatusHistory = async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
            return errorResponse(res, 'ID đơn hàng không hợp lệ.', HTTP_STATUS.BAD_REQUEST);
        }

        // Tái sử dụng getOrderById để lấy chi tiết đơn hàng (đã kèm orderStatusHistory)
        const order = await orderService.getOrderById(id, req.user.id, req.user.roles);
        return successResponse(res, order.orderStatusHistory, 'Lấy lịch sử trạng thái đơn hàng thành công.');
    } catch (error) {
        console.error('Lỗi getOrderStatusHistory controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi lấy lịch sử trạng thái đơn hàng.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};
