import * as tableService from '../services/tableService.js';
import { successResponse, errorResponse } from '../utils/response.js';
import { HTTP_STATUS } from '../utils/constants.js';

/**
 * Lấy danh sách toàn bộ bàn ăn
 */
export const getTables = async (req, res) => {
    try {
        const tables = await tableService.getTables();
        return successResponse(res, tables, 'Lấy danh sách bàn ăn thành công.');
    } catch (error) {
        console.error('Lỗi getTables controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi lấy danh sách bàn ăn.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Tạo bàn ăn mới
 */
export const createTable = async (req, res) => {
    try {
        const table = await tableService.createTable(req.body);
        return successResponse(res, table, 'Tạo bàn ăn mới thành công.', HTTP_STATUS.CREATED);
    } catch (error) {
        console.error('Lỗi createTable controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi tạo bàn ăn.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Cập nhật thông tin bàn ăn
 */
export const updateTable = async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
            return errorResponse(res, 'ID bàn ăn không hợp lệ.', HTTP_STATUS.BAD_REQUEST);
        }

        const table = await tableService.updateTable(id, req.body);
        return successResponse(res, table, 'Cập nhật thông tin bàn ăn thành công.');
    } catch (error) {
        console.error('Lỗi updateTable controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi cập nhật thông tin bàn ăn.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Cập nhật trạng thái bàn ăn
 */
export const updateTableStatus = async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
            return errorResponse(res, 'ID bàn ăn không hợp lệ.', HTTP_STATUS.BAD_REQUEST);
        }

        const { status } = req.body;
        const table = await tableService.updateTableStatus(id, status);
        return successResponse(res, table, 'Cập nhật trạng thái bàn ăn thành công.');
    } catch (error) {
        console.error('Lỗi updateTableStatus controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi cập nhật trạng thái bàn ăn.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Xóa bàn ăn
 */
export const deleteTable = async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
            return errorResponse(res, 'ID bàn ăn không hợp lệ.', HTTP_STATUS.BAD_REQUEST);
        }

        const result = await tableService.deleteTable(id);
        return successResponse(res, result, 'Xóa bàn ăn thành công.');
    } catch (error) {
        console.error('Lỗi deleteTable controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi xóa bàn ăn.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};
