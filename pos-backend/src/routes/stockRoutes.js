import { Router } from 'express';
import * as stockController from '../controllers/stockController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { authorize } from '../middlewares/roleMiddleware.js';
import { validateRequest } from '../middlewares/validateMiddleware.js';
import { emptyQuerySchema } from '../validations/commonValidation.js';
import { createStockImportSchema, createStockAdjustmentSchema } from '../validations/stockValidation.js';

const router = Router();

// Tất cả các route quản lý kho đều yêu cầu đăng nhập (authenticated user)
router.use(protect);

// [ADMIN, STAFF] Xem lịch sử nhập kho
router.get('/imports', authorize('ADMIN', 'STAFF'), validateRequest(emptyQuerySchema, 'query'), stockController.getStockImports);

// [ADMIN, STAFF] Thực hiện nhập kho hàng ngày (cộng dồn tồn kho nguyên liệu)
router.post('/imports', authorize('ADMIN', 'STAFF'), validateRequest(createStockImportSchema), stockController.createStockImport);

// [ADMIN, STAFF] Xem lịch sử điều chỉnh kho
router.get('/adjustments', authorize('ADMIN', 'STAFF'), validateRequest(emptyQuerySchema, 'query'), stockController.getStockAdjustments);

// [ADMIN only] Thực hiện điều chỉnh kho thủ công (kiểm kho, hao hụt nguyên tử)
router.post('/adjustments', authorize('ADMIN'), validateRequest(createStockAdjustmentSchema), stockController.createStockAdjustment);

export default router;
