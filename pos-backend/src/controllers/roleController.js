import * as roleService from '../services/roleService.js';
import { successResponse, errorResponse } from '../utils/response.js';
import { HTTP_STATUS } from '../utils/constants.js';

/**
 * Lấy danh sách toàn bộ roles
 */
export const getRoles = async (req, res) => {
    try {
        const roles = await roleService.getRoles();
        return successResponse(res, roles, 'Lấy danh sách Role thành công.');
    } catch (error) {
        console.error('Lỗi getRoles controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi lấy danh sách Role.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Tạo role mới
 */
export const createRole = async (req, res) => {
    try {
        const role = await roleService.createRole(req.body);
        return successResponse(res, role, 'Tạo Role mới thành công.', HTTP_STATUS.CREATED);
    } catch (error) {
        console.error('Lỗi createRole controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi tạo Role.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Cập nhật thông tin role
 */
export const updateRole = async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
            return errorResponse(res, 'Role ID không hợp lệ.', HTTP_STATUS.BAD_REQUEST);
        }

        const role = await roleService.updateRole(id, req.body);
        return successResponse(res, role, 'Cập nhật Role thành công.');
    } catch (error) {
        console.error('Lỗi updateRole controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi cập nhật Role.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};
