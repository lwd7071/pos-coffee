import { Router } from 'express';
import * as roleController from '../controllers/roleController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { authorize } from '../middlewares/roleMiddleware.js';
import { validateRequest } from '../middlewares/validateMiddleware.js';
import { emptyQuerySchema, idParamSchema } from '../validations/commonValidation.js';
import { createRoleSchema, updateRoleSchema } from '../validations/roleValidation.js';

const router = Router();

// Tất cả các route quản lý role đều yêu cầu đăng nhập và có quyền ADMIN
router.use(protect);
router.use(authorize('ADMIN'));

router.get('/', validateRequest(emptyQuerySchema, 'query'), roleController.getRoles);
router.post('/', validateRequest(createRoleSchema), roleController.createRole);
router.put('/:id', validateRequest(idParamSchema, 'params'), validateRequest(updateRoleSchema), roleController.updateRole);

export default router;
