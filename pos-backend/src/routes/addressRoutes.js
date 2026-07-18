import { Router } from 'express';
import * as addressController from '../controllers/addressController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { validateRequest } from '../middlewares/validateMiddleware.js';
import { createAddressSchema, updateAddressSchema } from '../validations/addressValidation.js';

const router = Router();

// Tất cả các route địa chỉ giao hàng đều yêu cầu đăng nhập
router.use(protect);

router.get('/', addressController.getAddresses);
router.post('/', validateRequest(createAddressSchema), addressController.createAddress);
router.put('/:id', validateRequest(updateAddressSchema), addressController.updateAddress);
router.patch('/:id/default', addressController.setDefaultAddress);
router.delete('/:id', addressController.deleteAddress);

export default router;
