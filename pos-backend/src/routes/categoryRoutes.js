import { Router } from 'express';
import * as categoryController from '../controllers/categoryController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { authorize } from '../middlewares/roleMiddleware.js';
import { validateRequest } from '../middlewares/validateMiddleware.js';
import { createCategorySchema, updateCategorySchema } from '../validations/categoryValidation.js';

const router = Router();

// Tất cả APIs danh mục đều yêu cầu đăng nhập
router.use(protect);

// Xem danh mục: Tất cả user đều được truy cập
router.get('/', categoryController.getCategories);
router.get('/:id', categoryController.getCategoryById);

// Thao tác chỉnh sửa danh mục: Chỉ ADMIN và STAFF được phép
router.post('/', authorize('ADMIN', 'STAFF'), validateRequest(createCategorySchema), categoryController.createCategory);
router.put('/:id', authorize('ADMIN', 'STAFF'), validateRequest(updateCategorySchema), categoryController.updateCategory);
router.delete('/:id', authorize('ADMIN', 'STAFF'), categoryController.deleteCategory);

export default router;
