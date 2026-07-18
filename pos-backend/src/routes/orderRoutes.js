import { Router } from 'express';
import * as orderController from '../controllers/orderController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { authorize } from '../middlewares/roleMiddleware.js';
import { validateRequest } from '../middlewares/validateMiddleware.js';
import { createOrderSchema, updateOrderStatusSchema } from '../validations/orderValidation.js';

const router = Router();

// Tất cả các route đơn hàng đều yêu cầu đăng nhập
router.use(protect);

// Xem danh sách đơn: ADMIN và STAFF được phép
router.get('/', authorize('ADMIN', 'STAFF'), orderController.getOrders);

// Tạo đơn hàng mới: Tất cả user đăng nhập đều được phép
router.post('/', validateRequest(createOrderSchema), orderController.createOrder);

// Chi tiết đơn hàng: User tự xem của mình, ADMIN/STAFF được xem tất cả
router.get('/:id', orderController.getOrderById);

// Cập nhật trạng thái đơn hàng: Chỉ ADMIN và STAFF được phép
router.patch('/:id/status', authorize('ADMIN', 'STAFF'), validateRequest(updateOrderStatusSchema), orderController.updateOrderStatus);

// Xem lịch sử đổi trạng thái của đơn: Chỉ ADMIN và STAFF được phép
router.get('/:id/history', authorize('ADMIN', 'STAFF'), orderController.getOrderStatusHistory);

export default router;
