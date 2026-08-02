import { Router } from 'express';
import * as dashboardController from '../controllers/dashboardController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { authorize } from '../middlewares/roleMiddleware.js';
import { validateRequest } from '../middlewares/validateMiddleware.js';
import { emptyQuerySchema } from '../validations/commonValidation.js';
import {
    getRevenueSchema,
    getTopProductsSchema,
    getOrderStatsSchema
} from '../validations/dashboardValidation.js';

const router = Router();

// Tất cả các API dashboard yêu cầu đăng nhập và role ADMIN
router.use(protect);
router.use(authorize('ADMIN'));

router.get('/overview', validateRequest(emptyQuerySchema, 'query'), dashboardController.getOverview);
router.get('/revenue', validateRequest(getRevenueSchema, 'query'), dashboardController.getRevenue);
router.get('/top-products', validateRequest(getTopProductsSchema, 'query'), dashboardController.getTopProducts);
router.get('/order-stats', validateRequest(getOrderStatsSchema, 'query'), dashboardController.getOrderStats);

export default router;
