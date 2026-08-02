import { Router } from 'express';
import * as couponController from '../controllers/couponController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { authorize } from '../middlewares/roleMiddleware.js';
import { validateRequest } from '../middlewares/validateMiddleware.js';
import { emptyQuerySchema, idParamSchema } from '../validations/commonValidation.js';
import { createCouponSchema, updateCouponSchema, validateCouponSchema } from '../validations/couponValidation.js';

const router = Router();

// Tất cả các API liên quan đến coupon đều yêu cầu đăng nhập
router.use(protect);

// Xem danh sách, Thêm, Sửa, Xóa Coupon: Chỉ ADMIN mới được thực hiện
router.get('/', authorize('ADMIN'), validateRequest(emptyQuerySchema, 'query'), couponController.getCoupons);
router.post('/', authorize('ADMIN'), validateRequest(createCouponSchema), couponController.createCoupon);
router.put('/:id', authorize('ADMIN'), validateRequest(idParamSchema, 'params'), validateRequest(updateCouponSchema), couponController.updateCoupon);
router.delete('/:id', authorize('ADMIN'), validateRequest(idParamSchema, 'params'), couponController.deleteCoupon);

// Xác thực coupon áp vào đơn hàng: Tất cả người dùng đăng nhập đều có quyền
router.post('/validate', validateRequest(validateCouponSchema), couponController.validateCoupon);

export default router;
