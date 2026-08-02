import { Router } from 'express';
import * as categoryController from '../controllers/categoryController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { authorize } from '../middlewares/roleMiddleware.js';
import { validateRequest } from '../middlewares/validateMiddleware.js';
import { categoryListQuerySchema } from '../validations/queryValidation.js';
import { createCategorySchema, updateCategorySchema } from '../validations/categoryValidation.js';
import { emptyQuerySchema, idParamSchema } from '../validations/commonValidation.js';

const router = Router();

// Public APIs (Xem danh sách danh mục công khai)
router.get('/', validateRequest(categoryListQuerySchema, 'query'), categoryController.getCategories);
router.get('/:id', validateRequest(idParamSchema, 'params'), validateRequest(emptyQuerySchema, 'query'), categoryController.getCategoryById);

// Tất cả các route bên dưới yêu cầu đăng nhập (authenticated user)
router.use(protect);

// [ADMIN only] Tạo danh mục sản phẩm mới
router.post('/', authorize('ADMIN'), validateRequest(createCategorySchema), categoryController.createCategory);

// [ADMIN only] Cập nhật thông tin danh mục sản phẩm
router.put('/:id', authorize('ADMIN'), validateRequest(idParamSchema, 'params'), validateRequest(updateCategorySchema), categoryController.updateCategory);

// [ADMIN only] Xóa mềm danh mục (soft delete)
router.delete('/:id', authorize('ADMIN'), validateRequest(idParamSchema, 'params'), categoryController.deleteCategory);

export default router;
