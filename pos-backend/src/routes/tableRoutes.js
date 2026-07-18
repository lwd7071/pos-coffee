import { Router } from 'express';
import * as tableController from '../controllers/tableController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { authorize } from '../middlewares/roleMiddleware.js';
import { validateRequest } from '../middlewares/validateMiddleware.js';
import { createTableSchema, updateTableSchema, updateTableStatusSchema } from '../validations/tableValidation.js';

const router = Router();

// Tất cả APIs liên quan đến bàn ăn đều yêu cầu đăng nhập
router.use(protect);

// Xem danh sách bàn: ADMIN và STAFF đều có quyền
router.get('/', authorize('ADMIN', 'STAFF'), tableController.getTables);

// Tạo bàn mới: Chỉ ADMIN được phép
router.post('/', authorize('ADMIN'), validateRequest(createTableSchema), tableController.createTable);

// Sửa tên/trạng thái bàn: Chỉ ADMIN được phép
router.put('/:id', authorize('ADMIN'), validateRequest(updateTableSchema), tableController.updateTable);

// Cập nhật riêng trạng thái bàn (AVAILABLE / OCCUPIED): ADMIN và STAFF đều được phép
router.patch('/:id/status', authorize('ADMIN', 'STAFF'), validateRequest(updateTableStatusSchema), tableController.updateTableStatus);

// Xóa bàn ăn: Chỉ ADMIN được phép
router.delete('/:id', authorize('ADMIN'), tableController.deleteTable);

export default router;
