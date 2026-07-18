import { Router } from 'express';
import * as ingredientController from '../controllers/ingredientController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { authorize } from '../middlewares/roleMiddleware.js';
import { validateRequest } from '../middlewares/validateMiddleware.js';
import { createIngredientSchema, updateIngredientSchema } from '../validations/ingredientValidation.js';

const router = Router();

// Tất cả các API liên quan đến nguyên liệu đều yêu cầu đăng nhập
router.use(protect);

// Xem danh sách và cảnh báo tồn kho: ADMIN và STAFF đều có quyền
router.get('/', authorize('ADMIN', 'STAFF'), ingredientController.getIngredients);
router.get('/low-stock', authorize('ADMIN', 'STAFF'), ingredientController.getLowStockIngredients);

// Các thao tác thay đổi dữ liệu (Thêm, Sửa, Xóa): Chỉ ADMIN được phép
router.post('/', authorize('ADMIN'), validateRequest(createIngredientSchema), ingredientController.createIngredient);
router.put('/:id', authorize('ADMIN'), validateRequest(updateIngredientSchema), ingredientController.updateIngredient);
router.delete('/:id', authorize('ADMIN'), ingredientController.deleteIngredient);

export default router;
