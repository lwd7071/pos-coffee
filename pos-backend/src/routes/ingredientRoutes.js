import { Router } from 'express';
import * as ingredientController from '../controllers/ingredientController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { authorize } from '../middlewares/roleMiddleware.js';
import { validateRequest } from '../middlewares/validateMiddleware.js';
import { emptyQuerySchema, idParamSchema } from '../validations/commonValidation.js';
import { createIngredientSchema, updateIngredientSchema } from '../validations/ingredientValidation.js';

const router = Router();

// Tất cả các route quản lý nguyên liệu master đều yêu cầu đăng nhập (authenticated user)
router.use(protect);

// [ADMIN, STAFF] Xem danh sách nguyên liệu master theo Đơn vị cơ sở
router.get('/', authorize('ADMIN', 'STAFF'), validateRequest(emptyQuerySchema, 'query'), ingredientController.getIngredients);

// [ADMIN, STAFF] Xem danh sách nguyên liệu chạm ngưỡng cảnh báo tồn kho (low stock)
router.get('/low-stock', authorize('ADMIN', 'STAFF'), validateRequest(emptyQuerySchema, 'query'), ingredientController.getLowStockIngredients);

// [ADMIN only] Tạo mới nguyên liệu master (name, unit, minStock, costPerUnit)
router.post('/', authorize('ADMIN'), validateRequest(createIngredientSchema), ingredientController.createIngredient);

// [ADMIN only] Cập nhật thông tin nguyên liệu master (Chặn đổi đơn vị nếu tồn kho > 0)
router.put('/:id', authorize('ADMIN'), validateRequest(idParamSchema, 'params'), validateRequest(updateIngredientSchema), ingredientController.updateIngredient);

// [ADMIN only] Xóa nguyên liệu master (Chặn xóa nếu nguyên liệu đang được dùng trong công thức món ACTIVE/OUT_OF_STOCK)
router.delete('/:id', authorize('ADMIN'), validateRequest(idParamSchema, 'params'), ingredientController.deleteIngredient);

export default router;
