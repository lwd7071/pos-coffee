import * as authService from '../services/authService.js';
import { successResponse, errorResponse } from '../utils/response.js';
import { HTTP_STATUS } from '../utils/constants.js';

/**
 * Đăng ký tài khoản
 */
export const register = async (req, res) => {
    try {
        const user = await authService.register(req.body);
        return successResponse(res, user, 'Đăng ký tài khoản thành công.', HTTP_STATUS.CREATED);
    } catch (error) {
        console.error('Lỗi register controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi đăng ký tài khoản.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Đăng nhập
 */
export const login = async (req, res) => {
    try {
        const { email, password } = req.body;
        const result = await authService.login(email, password);
        return successResponse(res, result, 'Đăng nhập thành công.');
    } catch (error) {
        console.error('Lỗi login controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi đăng nhập.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Refresh Token
 */
export const refreshToken = async (req, res) => {
    try {
        const { refreshToken } = req.body;
        if (!refreshToken) {
            return errorResponse(res, 'Vui lòng cung cấp Refresh Token.', HTTP_STATUS.BAD_REQUEST);
        }

        const result = await authService.refreshToken(refreshToken);
        return successResponse(res, result, 'Lấy Access Token mới thành công.');
    } catch (error) {
        console.error('Lỗi refreshToken controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi xác thực Refresh Token.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Đăng xuất
 */
export const logout = async (req, res) => {
    try {
        const result = await authService.logout();
        return successResponse(res, null, result.message);
    } catch (error) {
        console.error('Lỗi logout controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi đăng xuất.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Lấy thông tin tài khoản hiện tại
 */
export const getMe = async (req, res) => {
    try {
        const user = await authService.getMe(req.user.id);
        return successResponse(res, user, 'Lấy thông tin tài khoản thành công.');
    } catch (error) {
        console.error('Lỗi getMe controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi lấy thông tin tài khoản.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};
