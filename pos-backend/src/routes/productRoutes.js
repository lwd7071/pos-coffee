import { Router } from 'express';
import * as productController from '../controllers/productController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { authorize } from '../middlewares/roleMiddleware.js';
import { validateRequest } from '../middlewares/validateMiddleware.js';
import { uploadSingleImage, parseJsonField } from '../middlewares/uploadMiddleware.js';
import { createProductSchema, updateProductSchema } from '../validations/productValidation.js';

const router = Router();

// Tất cả APIs sản phẩm đều yêu cầu đăng nhập
router.use(protect);

// Xem sản phẩm & công thức: Tất cả user đều được truy cập
router.get('/', productController.getProducts);
router.get('/:id', productController.getProductById);
router.get('/:id/ingredients', authorize('ADMIN', 'STAFF'), productController.getProductRecipe);

// Thao tác chỉnh sửa sản phẩm & công thức: Chỉ ADMIN được phép
router.post(
    '/',
    authorize('ADMIN'),
    uploadSingleImage('image'),
    parseJsonField('ingredients'),
    validateRequest(createProductSchema),
    productController.createProduct
);

router.put(
    '/:id/ingredients',
    authorize('ADMIN'),
    productController.updateProductRecipe
);

router.put(
    '/:id',
    authorize('ADMIN'),
    uploadSingleImage('image'),
    parseJsonField('ingredients'),
    validateRequest(updateProductSchema),
    productController.updateProduct
);

router.delete('/:id', authorize('ADMIN'), productController.deleteProduct);

export default router;

