import * as dashboardService from '../services/dashboardService.js';
import { successResponse, errorResponse } from '../utils/response.js';
import { HTTP_STATUS } from '../utils/constants.js';

/**
 * Lấy tổng quan hôm nay
 */
export const getOverview = async (req, res) => {
    try {
        const overview = await dashboardService.getTodayOverview();
        return successResponse(res, overview, 'Lấy tổng quan báo cáo hôm nay thành công.');
    } catch (error) {
        console.error('Lỗi getOverview controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi lấy báo cáo tổng quan.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Thống kê doanh thu theo kỳ
 */
export const getRevenue = async (req, res) => {
    try {
        const { startDate, endDate, period } = req.query;
        const stats = await dashboardService.getRevenueStats(startDate, endDate, period);
        return successResponse(res, stats, 'Lấy báo cáo doanh thu thành công.');
    } catch (error) {
        console.error('Lỗi getRevenue controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi lấy báo cáo doanh thu.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Lấy danh sách sản phẩm bán chạy nhất
 */
export const getTopProducts = async (req, res) => {
    try {
        const { startDate, endDate, limit } = req.query;
        const products = await dashboardService.getTopProducts(startDate, endDate, limit);
        return successResponse(res, products, 'Lấy danh sách sản phẩm bán chạy thành công.');
    } catch (error) {
        console.error('Lỗi getTopProducts controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi lấy danh sách sản phẩm bán chạy.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Thống kê đơn hàng
 */
export const getOrderStats = async (req, res) => {
    try {
        const { startDate, endDate } = req.query;
        const stats = await dashboardService.getOrderStats(startDate, endDate);
        return successResponse(res, stats, 'Lấy thống kê đơn hàng thành công.');
    } catch (error) {
        console.error('Lỗi getOrderStats controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi lấy thống kê đơn hàng.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};
