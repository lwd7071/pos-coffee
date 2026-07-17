import * as userService from '../services/userService.js';
import { successResponse, errorResponse, paginatedResponse } from '../utils/response.js';
import { HTTP_STATUS } from '../utils/constants.js';
import { getPagination, getPaginationInfo } from '../utils/pagination.js';

/**
 * Lấy danh sách Users (phân trang, tìm kiếm)
 */
export const getUsers = async (req, res) => {
    try {
        const pagination = getPagination(req.query);
        const { name, email, phone, status, search } = req.query;
        
        const filters = { name, email, phone, status, search };
        const { users, total } = await userService.getUsers(filters, pagination);

        const paginationInfo = getPaginationInfo(pagination.page, pagination.limit, total);
        return paginatedResponse(res, users, paginationInfo, 'Lấy danh sách người dùng thành công.');
    } catch (error) {
        console.error('Lỗi getUsers controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi lấy danh sách người dùng.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Lấy thông tin chi tiết User kèm roles
 */
export const getUserById = async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
            return errorResponse(res, 'User ID không hợp lệ.', HTTP_STATUS.BAD_REQUEST);
        }

        const user = await userService.getUserById(id);
        return successResponse(res, user, 'Lấy thông tin người dùng thành công.');
    } catch (error) {
        console.error('Lỗi getUserById controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi lấy chi tiết người dùng.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Tạo User mới (ADMIN sử dụng)
 */
export const createUser = async (req, res) => {
    try {
        const user = await userService.createUser(req.body);
        return successResponse(res, user, 'Tạo người dùng mới thành công.', HTTP_STATUS.CREATED);
    } catch (error) {
        console.error('Lỗi createUser controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi tạo người dùng.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Cập nhật thông tin cơ bản User
 */
export const updateUser = async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
            return errorResponse(res, 'User ID không hợp lệ.', HTTP_STATUS.BAD_REQUEST);
        }

        const user = await userService.updateUser(id, req.body);
        return successResponse(res, user, 'Cập nhật thông tin người dùng thành công.');
    } catch (error) {
        console.error('Lỗi updateUser controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi cập nhật thông tin người dùng.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Soft delete User
 */
export const deleteUser = async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
            return errorResponse(res, 'User ID không hợp lệ.', HTTP_STATUS.BAD_REQUEST);
        }

        const result = await userService.deleteUser(id);
        return successResponse(res, result.id, result.message);
    } catch (error) {
        console.error('Lỗi deleteUser controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi xóa người dùng.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Gán danh sách Roles cho User (ADMIN sử dụng)
 */
export const assignRoles = async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const { roleIds } = req.body;

        if (isNaN(id)) {
            return errorResponse(res, 'User ID không hợp lệ.', HTTP_STATUS.BAD_REQUEST);
        }

        if (!roleIds || !Array.isArray(roleIds)) {
            return errorResponse(res, 'roleIds phải là một mảng.', HTTP_STATUS.BAD_REQUEST);
        }

        const user = await userService.assignRoles(id, roleIds);
        return successResponse(res, user, 'Gán vai trò thành công.');
    } catch (error) {
        console.error('Lỗi assignRoles controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi gán vai trò.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};
