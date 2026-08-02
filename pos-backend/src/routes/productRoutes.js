import { Router } from 'express';
import * as productController from '../controllers/productController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { authorize } from '../middlewares/roleMiddleware.js';
import { validateRequest } from '../middlewares/validateMiddleware.js';
import { emptyQuerySchema, idParamSchema } from '../validations/commonValidation.js';
import { productListQuerySchema } from '../validations/queryValidation.js';
import { uploadSingleImage, parseJsonField } from '../middlewares/uploadMiddleware.js';
import { createProductSchema, updateProductRecipeSchema, updateProductSchema } from '../validations/productValidation.js';

const router = Router();

// Public APIs (Xem danh sách & chi tiết sản phẩm công khai)
router.get('/', validateRequest(productListQuerySchema, 'query'), productController.getProducts);
router.get('/:id', validateRequest(idParamSchema, 'params'), validateRequest(emptyQuerySchema, 'query'), productController.getProductById);

// Tất cả các route bên dưới yêu cầu đăng nhập (authenticated user)
router.use(protect);

// [ADMIN, STAFF] Xem công thức chế biến & định lượng nguyên liệu của sản phẩm
router.get('/:id/ingredients', authorize('ADMIN', 'STAFF'), validateRequest(idParamSchema, 'params'), validateRequest(emptyQuerySchema, 'query'), productController.getProductRecipe);

// [ADMIN only] Tạo sản phẩm mới kèm khai báo công thức chế biến nguyên liệu
router.post(
    '/',
    authorize('ADMIN'),
    uploadSingleImage('image'),
    parseJsonField('ingredients'),
    validateRequest(createProductSchema),
    productController.createProduct
);

// [ADMIN only] Cập nhật riêng công thức chế biến nguyên liệu của sản phẩm
router.put(
    '/:id/ingredients',
    authorize('ADMIN'),
    validateRequest(idParamSchema, 'params'),
    validateRequest(updateProductRecipeSchema),
    productController.updateProductRecipe
);

// [ADMIN only] Cập nhật sản phẩm & công thức chế biến nguyên liệu
router.put(
    '/:id',
    authorize('ADMIN'),
    validateRequest(idParamSchema, 'params'),
    uploadSingleImage('image'),
    parseJsonField('ingredients'),
    validateRequest(updateProductSchema),
    productController.updateProduct
);

// [ADMIN only] Xóa mềm sản phẩm (soft delete)
router.delete('/:id', authorize('ADMIN'), validateRequest(idParamSchema, 'params'), productController.deleteProduct);

export default router;

