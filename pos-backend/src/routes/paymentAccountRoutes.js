import express from 'express';
import * as paymentAccountController from '../controllers/paymentAccountController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { authorize } from '../middlewares/roleMiddleware.js';
import { uploadSingleImage } from '../middlewares/uploadMiddleware.js';
import { validateRequest } from '../middlewares/validateMiddleware.js';
import { idParamSchema } from '../validations/commonValidation.js';
import { activePaymentAccountQuerySchema, paymentAccountListQuerySchema } from '../validations/queryValidation.js';
import { createPaymentAccountSchema, updatePaymentAccountSchema } from '../validations/paymentAccountValidation.js';

const router = express.Router();

// [Public / Any authenticated role] Lấy tài khoản nhận tiền đang hoạt động (dùng cho thanh toán POS checkout)
router.get('/active', validateRequest(activePaymentAccountQuerySchema, 'query'), paymentAccountController.getActivePaymentAccount);

// [ADMIN only] Lấy toàn bộ danh sách tài khoản nhận tiền (bảng Admin)
router.get('/', protect, authorize('ADMIN'), validateRequest(paymentAccountListQuerySchema, 'query'), paymentAccountController.getPaymentAccounts);

// [ADMIN only] Tạo tài khoản nhận tiền mới kèm tải lên ảnh QR tĩnh
router.post(
  '/',
  protect,
  authorize('ADMIN'),
  uploadSingleImage('image'),
  validateRequest(createPaymentAccountSchema),
  paymentAccountController.createPaymentAccount
);

// [ADMIN only] Cập nhật thông tin tài khoản nhận tiền & thay ảnh QR tĩnh
router.put(
  '/:id',
  protect,
  authorize('ADMIN'),
  validateRequest(idParamSchema, 'params'),
  uploadSingleImage('image'),
  validateRequest(updatePaymentAccountSchema),
  paymentAccountController.updatePaymentAccount
);

// [ADMIN only] Xóa tài khoản nhận tiền & dọn dẹp ảnh qua Storage Module
router.delete(
  '/:id',
  protect,
  authorize('ADMIN'),
  validateRequest(idParamSchema, 'params'),
  paymentAccountController.deletePaymentAccount
);

export default router;

