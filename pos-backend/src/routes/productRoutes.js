import { Router } from 'express';
import * as productController from '../controllers/productController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { authorize } from '../middlewares/roleMiddleware.js';
import { validateRequest } from '../middlewares/validateMiddleware.js';
import { uploadSingleImage } from '../middlewares/uploadMiddleware.js';
import { createProductSchema, updateProductSchema } from '../validations/productValidation.js';

const router = Router();

// Tất cả APIs sản phẩm đều yêu cầu đăng nhập
router.use(protect);

// Xem sản phẩm: Tất cả user đều được truy cập
router.get('/', productController.getProducts);
router.get('/:id', productController.getProductById);

// Thao tác chỉnh sửa sản phẩm: Chỉ ADMIN và STAFF được phép
// Lưu ý: Phải đặt uploadSingleImage('image') trước validateRequest để Multer parse req.body chứa dữ liệu text
router.post(
    '/',
    authorize('ADMIN', 'STAFF'),
    uploadSingleImage('image'),
    validateRequest(createProductSchema),
    productController.createProduct
);

router.put(
    '/:id',
    authorize('ADMIN', 'STAFF'),
    uploadSingleImage('image'),
    validateRequest(updateProductSchema),
    productController.updateProduct
);

router.delete('/:id', authorize('ADMIN', 'STAFF'), productController.deleteProduct);

export default router;
