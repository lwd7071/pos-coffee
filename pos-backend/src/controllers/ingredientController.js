import * as ingredientService from '../services/ingredientService.js';
import { successResponse, errorResponse } from '../utils/response.js';
import { HTTP_STATUS } from '../utils/constants.js';

/**
 * Lấy danh sách nguyên liệu hoạt động
 */
export const getIngredients = async (req, res) => {
    try {
        const ingredients = await ingredientService.getIngredients();
        return successResponse(res, ingredients, 'Lấy danh sách nguyên liệu thành công.');
    } catch (error) {
        console.error('Lỗi getIngredients controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi lấy danh sách nguyên liệu.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Lấy danh sách nguyên liệu tồn kho thấp
 */
export const getLowStockIngredients = async (req, res) => {
    try {
        const ingredients = await ingredientService.getLowStockIngredients();
        return successResponse(res, ingredients, 'Lấy danh sách nguyên liệu tồn kho thấp thành công.');
    } catch (error) {
        console.error('Lỗi getLowStockIngredients controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi kiểm tra tồn kho.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Tạo mới nguyên liệu
 */
export const createIngredient = async (req, res) => {
    try {
        const ingredient = await ingredientService.createIngredient(req.body);
        return successResponse(res, ingredient, 'Tạo nguyên liệu mới thành công.', HTTP_STATUS.CREATED);
    } catch (error) {
        console.error('Lỗi createIngredient controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi tạo nguyên liệu.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Cập nhật thông tin nguyên liệu
 */
export const updateIngredient = async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
            return errorResponse(res, 'ID nguyên liệu không hợp lệ.', HTTP_STATUS.BAD_REQUEST);
        }

        const ingredient = await ingredientService.updateIngredient(id, req.body);
        return successResponse(res, ingredient, 'Cập nhật nguyên liệu thành công.');
    } catch (error) {
        console.error('Lỗi updateIngredient controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi cập nhật nguyên liệu.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Xóa nguyên liệu (soft delete)
 */
export const deleteIngredient = async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
            return errorResponse(res, 'ID nguyên liệu không hợp lệ.', HTTP_STATUS.BAD_REQUEST);
        }

        const result = await ingredientService.deleteIngredient(id);
        return successResponse(res, result, 'Xóa nguyên liệu thành công.');
    } catch (error) {
        console.error('Lỗi deleteIngredient controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi xóa nguyên liệu.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};
