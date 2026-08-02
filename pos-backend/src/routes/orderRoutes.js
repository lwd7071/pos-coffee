import { Router } from 'express';
import * as orderController from '../controllers/orderController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { authorize } from '../middlewares/roleMiddleware.js';
import { validateRequest } from '../middlewares/validateMiddleware.js';
import { emptyQuerySchema, idParamSchema } from '../validations/commonValidation.js';
import { orderListQuerySchema } from '../validations/queryValidation.js';
import { createOrderSchema, updateOrderStatusSchema } from '../validations/orderValidation.js';
import { createReviewSchema } from '../validations/reviewValidation.js';

const router = Router();

// Tất cả các route quản lý đơn hàng đều yêu cầu đăng nhập (authenticated user)
router.use(protect);

// [Any authenticated role] Xem danh sách đơn hàng (ADMIN/STAFF xem tất cả, USER xem đơn của chính mình)
router.get('/', validateRequest(orderListQuerySchema, 'query'), orderController.getOrders);

// [Any authenticated role] Tạo đơn hàng mới (ADMIN/STAFF tạo đơn tại quầy IN_STORE, USER tạo đơn trực tuyến ONLINE)
router.post('/', validateRequest(createOrderSchema), orderController.createOrder);

// [USER] Đánh giá đơn hàng đã hoàn thành của chính mình
router.post('/:id/review', authorize('USER'), validateRequest(idParamSchema, 'params'), validateRequest(createReviewSchema), orderController.createReview);

// [Any authenticated role] Xem chi tiết đơn hàng (ADMIN/STAFF xem tất cả, USER chỉ xem đơn của chính mình)
router.get('/:id', validateRequest(idParamSchema, 'params'), validateRequest(emptyQuerySchema, 'query'), orderController.getOrderById);

// [ADMIN, STAFF] Cập nhật trạng thái đơn hàng (PENDING -> PROCESSING -> COMPLETED / CANCELLED)
router.patch('/:id/status', authorize('ADMIN', 'STAFF'), validateRequest(idParamSchema, 'params'), validateRequest(updateOrderStatusSchema), orderController.updateOrderStatus);

// [ADMIN, STAFF] Xem lịch sử đổi trạng thái của đơn hàng
router.get('/:id/history', authorize('ADMIN', 'STAFF'), validateRequest(idParamSchema, 'params'), validateRequest(emptyQuerySchema, 'query'), orderController.getOrderStatusHistory);

export default router;
