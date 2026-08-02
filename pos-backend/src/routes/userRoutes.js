import { Router } from 'express';
import * as userController from '../controllers/userController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { authorize } from '../middlewares/roleMiddleware.js';
import { validateRequest } from '../middlewares/validateMiddleware.js';
import { userListQuerySchema } from '../validations/queryValidation.js';
import { emptyQuerySchema, idParamSchema } from '../validations/commonValidation.js';
import { createUserSchema, updateUserSchema, assignRolesSchema } from '../validations/userValidation.js';

const router = Router();

// Tất cả các route quản lý user đều yêu cầu đăng nhập và có quyền ADMIN
router.use(protect);
router.use(authorize('ADMIN'));

router.get('/', validateRequest(userListQuerySchema, 'query'), userController.getUsers);
router.get('/:id', validateRequest(idParamSchema, 'params'), validateRequest(emptyQuerySchema, 'query'), userController.getUserById);
router.post('/', validateRequest(createUserSchema), userController.createUser);
router.put('/:id', validateRequest(idParamSchema, 'params'), validateRequest(updateUserSchema), userController.updateUser);
router.delete('/:id', validateRequest(idParamSchema, 'params'), userController.deleteUser);
router.post('/:id/roles', validateRequest(idParamSchema, 'params'), validateRequest(assignRolesSchema), userController.assignRoles);

export default router;
