import { Router } from 'express';
import * as stockController from '../controllers/stockController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { authorize } from '../middlewares/roleMiddleware.js';
import { validateRequest } from '../middlewares/validateMiddleware.js';
import { createStockImportSchema, createStockAdjustmentSchema } from '../validations/stockValidation.js';

const router = Router();

// Tất cả các route liên quan đến kho đều yêu cầu đăng nhập
router.use(protect);

// Xem lịch sử nhập kho và thực hiện nhập kho: ADMIN và STAFF đều được phép
router.get('/imports', authorize('ADMIN', 'STAFF'), stockController.getStockImports);
router.post('/imports', authorize('ADMIN', 'STAFF'), validateRequest(createStockImportSchema), stockController.createStockImport);

// Xem lịch sử điều chỉnh kho: ADMIN và STAFF được phép
router.get('/adjustments', authorize('ADMIN', 'STAFF'), stockController.getStockAdjustments);

// Thực hiện điều chỉnh kho: Chỉ ADMIN được phép
router.post('/adjustments', authorize('ADMIN'), validateRequest(createStockAdjustmentSchema), stockController.createStockAdjustment);

export default router;
