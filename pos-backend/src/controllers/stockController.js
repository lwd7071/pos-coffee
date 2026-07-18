import * as stockService from '../services/stockService.js';
import { successResponse, errorResponse } from '../utils/response.js';
import { HTTP_STATUS } from '../utils/constants.js';

/**
 * Lấy lịch sử nhập kho
 */
export const getStockImports = async (req, res) => {
    try {
        const imports = await stockService.getStockImports();
        return successResponse(res, imports, 'Lấy lịch sử nhập kho thành công.');
    } catch (error) {
        console.error('Lỗi getStockImports controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi lấy lịch sử nhập kho.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Nhập kho nguyên liệu mới
 */
export const createStockImport = async (req, res) => {
    try {
        const stockImport = await stockService.createStockImport(req.user.id, req.body);
        return successResponse(res, stockImport, 'Nhập kho nguyên liệu thành công.', HTTP_STATUS.CREATED);
    } catch (error) {
        console.error('Lỗi createStockImport controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi nhập kho.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Lấy lịch sử điều chỉnh kho
 */
export const getStockAdjustments = async (req, res) => {
    try {
        const adjustments = await stockService.getStockAdjustments();
        return successResponse(res, adjustments, 'Lấy lịch sử điều chỉnh kho thành công.');
    } catch (error) {
        console.error('Lỗi getStockAdjustments controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi lấy lịch sử điều chỉnh.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Điều chỉnh tồn kho thủ công
 */
export const createStockAdjustment = async (req, res) => {
    try {
        const stockAdjustment = await stockService.createStockAdjustment(req.user.id, req.body);
        return successResponse(res, stockAdjustment, 'Điều chỉnh tồn kho thành công.', HTTP_STATUS.CREATED);
    } catch (error) {
        console.error('Lỗi createStockAdjustment controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi điều chỉnh kho.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};
