import * as cashService from '../services/cashService.js';
import { successResponse, errorResponse } from '../utils/response.js';
import { HTTP_STATUS } from '../utils/constants.js';

/**
 * Lấy danh sách danh mục chi phí
 */
export const getExpenseCategories = async (req, res) => {
    try {
        const categories = await cashService.getExpenseCategories();
        return successResponse(res, categories, 'Lấy danh sách danh mục chi phí thành công.');
    } catch (error) {
        console.error('Lỗi getExpenseCategories controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi lấy danh sách danh mục chi phí.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Tạo danh mục chi phí mới
 */
export const createExpenseCategory = async (req, res) => {
    try {
        const category = await cashService.createExpenseCategory(req.body);
        return successResponse(res, category, 'Tạo danh mục chi phí mới thành công.', HTTP_STATUS.CREATED);
    } catch (error) {
        console.error('Lỗi createExpenseCategory controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi tạo danh mục chi phí.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Lấy danh sách giao dịch thu/chi
 */
export const getCashTransactions = async (req, res) => {
    try {
        const transactions = await cashService.getCashTransactions();
        return successResponse(res, transactions, 'Lấy lịch sử giao dịch thu/chi thành công.');
    } catch (error) {
        console.error('Lỗi getCashTransactions controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi lấy lịch sử giao dịch.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Ghi nhận giao dịch thu chi thủ công
 */
export const createCashTransaction = async (req, res) => {
    try {
        const transaction = await cashService.createCashTransaction(req.user.id, req.body);
        return successResponse(res, transaction, 'Ghi nhận giao dịch thành công.', HTTP_STATUS.CREATED);
    } catch (error) {
        console.error('Lỗi createCashTransaction controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi tạo giao dịch.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Báo cáo tổng hợp quỹ thu chi
 */
export const getCashTransactionsSummary = async (req, res) => {
    try {
        const summary = await cashService.getCashTransactionsSummary(req.query);
        return successResponse(res, summary, 'Lấy báo cáo tổng hợp quỹ thành công.');
    } catch (error) {
        console.error('Lỗi getCashTransactionsSummary controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi kết xuất báo cáo.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};
