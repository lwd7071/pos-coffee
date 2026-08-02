import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { validateRequest } from '../middlewares/validateMiddleware.js';
import { registerSchema, loginSchema, refreshTokenSchema } from '../validations/authValidation.js';
import { loginRateLimit, refreshRateLimit, registerRateLimit } from '../middlewares/authRateLimit.js';

const router = Router();

// APIs công khai (Public)
router.post('/register', registerRateLimit, validateRequest(registerSchema), authController.register);
router.post('/login', loginRateLimit, validateRequest(loginSchema), authController.login);
router.post('/refresh', refreshRateLimit, validateRequest(refreshTokenSchema), authController.refreshToken);
router.post('/refresh-token', refreshRateLimit, validateRequest(refreshTokenSchema), authController.refreshToken);


// Logout xác thực bằng refresh cookie; /me yêu cầu access JWT.
router.post('/logout', authController.logout);
router.get('/me', protect, authController.getMe);

export default router;
