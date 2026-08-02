import { Router } from 'express';
import * as addressController from '../controllers/addressController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { validateRequest } from '../middlewares/validateMiddleware.js';
import { emptyQuerySchema, idParamSchema } from '../validations/commonValidation.js';
import { createAddressSchema, updateAddressSchema } from '../validations/addressValidation.js';

const router = Router();

// Tất cả các route địa chỉ giao hàng đều yêu cầu đăng nhập
router.use(protect);

router.get('/', validateRequest(emptyQuerySchema, 'query'), addressController.getAddresses);
router.post('/', validateRequest(createAddressSchema), addressController.createAddress);
router.put('/:id', validateRequest(idParamSchema, 'params'), validateRequest(updateAddressSchema), addressController.updateAddress);
router.patch('/:id/default', validateRequest(idParamSchema, 'params'), addressController.setDefaultAddress);
router.delete('/:id', validateRequest(idParamSchema, 'params'), addressController.deleteAddress);

export default router;
