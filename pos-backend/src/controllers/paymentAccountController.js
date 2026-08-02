import * as paymentAccountService from '../services/paymentAccountService.js';
import { getStorageModule } from '../modules/storage/runtime.js';
import { successResponse, errorResponse } from '../utils/response.js';
import { HTTP_STATUS } from '../utils/constants.js';

export const getPaymentAccounts = async (req, res) => {
  try {
    const accounts = await paymentAccountService.getPaymentAccounts(req.query);
    return successResponse(res, accounts, 'Lấy danh sách tài khoản nhận tiền thành công.');
  } catch (error) {
    console.error('Lỗi getPaymentAccounts controller:', error);
    return errorResponse(res, error.message || 'Lỗi hệ thống khi lấy danh sách tài khoản.', error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

export const getActivePaymentAccount = async (req, res) => {
  try {
    const { type } = req.query;
    const accounts = await paymentAccountService.getActivePaymentAccounts(type);
    return successResponse(res, accounts, 'Lấy tài khoản nhận tiền active thành công.');
  } catch (error) {
    console.error('Lỗi getActivePaymentAccount controller:', error);
    return errorResponse(res, error.message || 'Lỗi hệ thống khi lấy tài khoản active.', error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

export const createPaymentAccount = async (req, res) => {
  let qrImageUrl = null;
  try {
    if (req.file) {
      qrImageUrl = await getStorageModule().upload(req.file, 'qr-codes');
    }

    const payload = {
      ...req.body,
      ...(qrImageUrl && { qrImageUrl })
    };

    const account = await paymentAccountService.createPaymentAccount(payload);
    return successResponse(res, account, 'Tạo tài khoản nhận tiền thành công.', HTTP_STATUS.CREATED);
  } catch (error) {
    console.error('Lỗi createPaymentAccount controller:', error);
    if (qrImageUrl) {
      await getStorageModule().delete(qrImageUrl);
    }
    return errorResponse(res, error.message || 'Lỗi hệ thống khi tạo tài khoản.', error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

export const updatePaymentAccount = async (req, res) => {
  let qrImageUrl = null;
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return errorResponse(res, 'ID tài khoản không hợp lệ.', HTTP_STATUS.BAD_REQUEST);
    }

    if (req.file) {
      qrImageUrl = await getStorageModule().upload(req.file, 'qr-codes');
    }

    const payload = {
      ...req.body,
      ...(qrImageUrl && { qrImageUrl })
    };

    const account = await paymentAccountService.updatePaymentAccount(id, payload);
    return successResponse(res, account, 'Cập nhật tài khoản nhận tiền thành công.');
  } catch (error) {
    console.error('Lỗi updatePaymentAccount controller:', error);
    if (qrImageUrl) {
      await getStorageModule().delete(qrImageUrl);
    }
    return errorResponse(res, error.message || 'Lỗi hệ thống khi cập nhật tài khoản.', error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};

export const deletePaymentAccount = async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return errorResponse(res, 'ID tài khoản không hợp lệ.', HTTP_STATUS.BAD_REQUEST);
    }

    const result = await paymentAccountService.deletePaymentAccount(id);
    return successResponse(res, result, 'Xóa tài khoản nhận tiền thành công.');
  } catch (error) {
    console.error('Lỗi deletePaymentAccount controller:', error);
    return errorResponse(res, error.message || 'Lỗi hệ thống khi xóa tài khoản.', error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR);
  }
};
