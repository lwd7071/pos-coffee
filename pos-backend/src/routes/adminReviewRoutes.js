import { Router } from 'express';
import * as adminReviewController from '../controllers/adminReviewController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { authorize } from '../middlewares/roleMiddleware.js';
import { validateRequest } from '../middlewares/validateMiddleware.js';
import { adminReviewAnalyticsQuerySchema, adminReviewListQuerySchema } from '../validations/adminReviewValidation.js';

const router = Router();

router.use(protect);
router.use(authorize('ADMIN'));

router.get('/analytics', validateRequest(adminReviewAnalyticsQuerySchema, 'query'), adminReviewController.getAnalytics);
router.get('/', validateRequest(adminReviewListQuerySchema, 'query'), adminReviewController.listReviews);

export default router;