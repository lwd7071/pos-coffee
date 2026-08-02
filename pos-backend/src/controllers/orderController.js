import * as orderQuery from '../services/orderQueryService.js';
import * as orderIntake from '../services/orderIntake.js';
import * as reviewService from '../services/reviewService.js';
import { successResponse, errorResponse, paginatedResponse } from '../utils/response.js';
import { HTTP_STATUS } from '../utils/constants.js';
import { getPagination, getPaginationInfo } from '../utils/pagination.js';

/**
 * Lấy danh sách đơn hàng
 */
export const getOrders = async (req, res) => {
    try {
        const { page, limit, skip } = getPagination(req.query);

        const filters = {
            status: req.query.status || null,
            orderType: req.query.orderType || null,
            search: req.query.search || null,
            startDate: req.query.startDate || null,
            endDate: req.query.endDate || null
        };

        const { orders, total } = await orderQuery.getOrders(filters, { skip, limit }, req.user);
        
        const pagination = getPaginationInfo(page, limit, total);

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

        const order = await orderQuery.getOrderById(id, req.user.id, req.user.roles);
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
        const order = await orderIntake.create(req.user, req.body);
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
        const order = await orderIntake.transition(id, status, req.user.id);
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
        const order = await orderQuery.getOrderById(id, req.user.id, req.user.roles);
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

/**
 * Tạo đánh giá cho đơn hàng đã hoàn thành của khách hàng.
 */
export const createReview = async (req, res) => {
    try {
        const review = await reviewService.createReview(
            Number.parseInt(req.params.id, 10),
            req.user.id,
            req.body
        );
        const response = successResponse(
            res,
            review,
            'Tạo đánh giá thành công.',
            HTTP_STATUS.CREATED
        );
        return response;
    } catch (error) {
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi tạo đánh giá.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};