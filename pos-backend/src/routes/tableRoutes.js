import { Router } from 'express';
import * as tableController from '../controllers/tableController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { authorize } from '../middlewares/roleMiddleware.js';
import { validateRequest } from '../middlewares/validateMiddleware.js';
import { emptyQuerySchema, idParamSchema } from '../validations/commonValidation.js';
import { createTableSchema, updateTableSchema, updateTableStatusSchema } from '../validations/tableValidation.js';

const router = Router();

// Tất cả các route quản lý bàn ăn đều yêu cầu đăng nhập (authenticated user)
router.use(protect);

// [ADMIN, STAFF] Xem sơ đồ & danh sách bàn ăn
router.get('/', authorize('ADMIN', 'STAFF'), validateRequest(emptyQuerySchema, 'query'), tableController.getTables);

// [ADMIN only] Tạo bàn ăn mới (gán khu vực, số chỗ ngồi)
router.post('/', authorize('ADMIN'), validateRequest(createTableSchema), tableController.createTable);

// [ADMIN only] Cập nhật thông tin bàn ăn (tên bàn, khu vực, chỗ ngồi, trạng thái)
router.put('/:id', authorize('ADMIN'), validateRequest(idParamSchema, 'params'), validateRequest(updateTableSchema), tableController.updateTable);

// [ADMIN, STAFF] Cập nhật nhanh trạng thái bàn ăn (AVAILABLE / OCCUPIED / RESERVED)
router.patch('/:id/status', authorize('ADMIN', 'STAFF'), validateRequest(idParamSchema, 'params'), validateRequest(updateTableStatusSchema), tableController.updateTableStatus);

// [ADMIN only] Xóa bàn ăn (Chặn xóa nếu bàn OCCUPIED, RESERVED hoặc còn đơn active)
router.delete('/:id', authorize('ADMIN'), validateRequest(idParamSchema, 'params'), tableController.deleteTable);

export default router;
