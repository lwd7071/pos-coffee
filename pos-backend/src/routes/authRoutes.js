import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { validateRequest } from '../middlewares/validateMiddleware.js';
import { registerSchema, loginSchema, refreshTokenSchema } from '../validations/authValidation.js';

const router = Router();

// APIs công khai (Public)
router.post('/register', validateRequest(registerSchema), authController.register);
router.post('/login', validateRequest(loginSchema), authController.login);
router.post('/refresh', validateRequest(refreshTokenSchema), authController.refreshToken);
router.post('/refresh-token', validateRequest(refreshTokenSchema), authController.refreshToken);


// APIs yêu cầu đăng nhập (Authenticated)
router.post('/logout', protect, authController.logout);
router.get('/me', protect, authController.getMe);

export default router;
