import * as categoryService from '../services/categoryService.js';
import { successResponse, errorResponse, paginatedResponse } from '../utils/response.js';
import { HTTP_STATUS } from '../utils/constants.js';
import { getPagination, getPaginationInfo } from '../utils/pagination.js';

/**
 * Lấy danh sách danh mục (hỗ trợ phân trang và tìm kiếm)
 */
export const getCategories = async (req, res) => {
    try {
        const { name, page, limit } = req.query;
        const filters = { name };

        // Nếu có truyền page hoặc limit thì mới thực hiện phân trang
        if (page || limit) {
            const pagination = getPagination(req.query);
            const { categories, total } = await categoryService.getCategories(filters, pagination);
            const paginationInfo = getPaginationInfo(pagination.page, pagination.limit, total);
            return paginatedResponse(res, categories, paginationInfo, 'Lấy danh sách danh mục thành công.');
        }

        // Ngược lại trả về tất cả
        const { categories } = await categoryService.getCategories(filters);
        return successResponse(res, categories, 'Lấy danh sách danh mục thành công.');
    } catch (error) {
        console.error('Lỗi getCategories controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi lấy danh sách danh mục.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Lấy chi tiết danh mục theo ID
 */
export const getCategoryById = async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
            return errorResponse(res, 'ID danh mục không hợp lệ.', HTTP_STATUS.BAD_REQUEST);
        }

        const category = await categoryService.getCategoryById(id);
        return successResponse(res, category, 'Lấy thông tin danh mục thành công.');
    } catch (error) {
        console.error('Lỗi getCategoryById controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi lấy chi tiết danh mục.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Tạo danh mục mới
 */
export const createCategory = async (req, res) => {
    try {
        const category = await categoryService.createCategory(req.body);
        return successResponse(res, category, 'Tạo danh mục mới thành công.', HTTP_STATUS.CREATED);
    } catch (error) {
        console.error('Lỗi createCategory controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi tạo danh mục.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Cập nhật danh mục
 */
export const updateCategory = async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
            return errorResponse(res, 'ID danh mục không hợp lệ.', HTTP_STATUS.BAD_REQUEST);
        }

        const category = await categoryService.updateCategory(id, req.body);
        return successResponse(res, category, 'Cập nhật danh mục thành công.');
    } catch (error) {
        console.error('Lỗi updateCategory controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi cập nhật danh mục.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Xóa danh mục (xóa mềm)
 */
export const deleteCategory = async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
            return errorResponse(res, 'ID danh mục không hợp lệ.', HTTP_STATUS.BAD_REQUEST);
        }

        const result = await categoryService.deleteCategory(id);
        return successResponse(res, result.id, result.message);
    } catch (error) {
        console.error('Lỗi deleteCategory controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi xóa danh mục.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};
