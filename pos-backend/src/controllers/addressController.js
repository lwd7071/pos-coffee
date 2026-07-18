import * as addressService from '../services/addressService.js';
import { successResponse, errorResponse } from '../utils/response.js';
import { HTTP_STATUS } from '../utils/constants.js';

/**
 * Lấy danh sách địa chỉ của người dùng hiện tại
 */
export const getAddresses = async (req, res) => {
    try {
        const addresses = await addressService.getAddresses(req.user.id);
        return successResponse(res, addresses, 'Lấy danh sách địa chỉ thành công.');
    } catch (error) {
        console.error('Lỗi getAddresses controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi lấy danh sách địa chỉ.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Thêm địa chỉ mới
 */
export const createAddress = async (req, res) => {
    try {
        const address = await addressService.createAddress(req.user.id, req.body);
        return successResponse(res, address, 'Thêm địa chỉ mới thành công.', HTTP_STATUS.CREATED);
    } catch (error) {
        console.error('Lỗi createAddress controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi thêm địa chỉ.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Cập nhật thông tin địa chỉ
 */
export const updateAddress = async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
            return errorResponse(res, 'ID địa chỉ không hợp lệ.', HTTP_STATUS.BAD_REQUEST);
        }

        const address = await addressService.updateAddress(id, req.user.id, req.body);
        return successResponse(res, address, 'Cập nhật địa chỉ thành công.');
    } catch (error) {
        console.error('Lỗi updateAddress controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi cập nhật địa chỉ.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Đặt địa chỉ làm mặc định
 */
export const setDefaultAddress = async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
            return errorResponse(res, 'ID địa chỉ không hợp lệ.', HTTP_STATUS.BAD_REQUEST);
        }

        const address = await addressService.setDefaultAddress(id, req.user.id);
        return successResponse(res, address, 'Đặt địa chỉ mặc định thành công.');
    } catch (error) {
        console.error('Lỗi setDefaultAddress controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi đặt địa chỉ mặc định.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Xóa địa chỉ
 */
export const deleteAddress = async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
            return errorResponse(res, 'ID địa chỉ không hợp lệ.', HTTP_STATUS.BAD_REQUEST);
        }

        const result = await addressService.deleteAddress(id, req.user.id);
        return successResponse(res, result, 'Xóa địa chỉ thành công.');
    } catch (error) {
        console.error('Lỗi deleteAddress controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi xóa địa chỉ.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};
