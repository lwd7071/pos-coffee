import { Router } from 'express';
import * as cashController from '../controllers/cashController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { authorize } from '../middlewares/roleMiddleware.js';
import { validateRequest } from '../middlewares/validateMiddleware.js';
import { emptyQuerySchema } from '../validations/commonValidation.js';
import { cashSummaryQuerySchema } from '../validations/queryValidation.js';
import { createExpenseCategorySchema, createCashTransactionSchema } from '../validations/cashValidation.js';

const router = Router();

// Tất cả các API dòng tiền đều yêu cầu đăng nhập
router.use(protect);

// Danh mục chi phí: ADMIN và STAFF đều được xem, chỉ ADMIN được tạo
router.get('/expense-categories', authorize('ADMIN', 'STAFF'), validateRequest(emptyQuerySchema, 'query'), cashController.getExpenseCategories);
router.post('/expense-categories', authorize('ADMIN'), validateRequest(createExpenseCategorySchema), cashController.createExpenseCategory);

// Quỹ thu chi thủ công và báo cáo: Chỉ dành riêng cho ADMIN
router.get('/', authorize('ADMIN'), validateRequest(emptyQuerySchema, 'query'), cashController.getCashTransactions);
router.post('/', authorize('ADMIN'), validateRequest(createCashTransactionSchema), cashController.createCashTransaction);
router.get('/summary', authorize('ADMIN'), validateRequest(cashSummaryQuerySchema, 'query'), cashController.getCashTransactionsSummary);

export default router;
