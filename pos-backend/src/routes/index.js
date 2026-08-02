import { Router } from 'express';
import authRoutes from './authRoutes.js';
import userRoutes from './userRoutes.js';
import roleRoutes from './roleRoutes.js';
import categoryRoutes from './categoryRoutes.js';
import productRoutes from './productRoutes.js';
import tableRoutes from './tableRoutes.js';
import couponRoutes from './couponRoutes.js';
import addressRoutes from './addressRoutes.js';
import orderRoutes from './orderRoutes.js';
import ingredientRoutes from './ingredientRoutes.js';
import stockRoutes from './stockRoutes.js';
import cashRoutes from './cashRoutes.js';
import dashboardRoutes from './dashboardRoutes.js';
import paymentAccountRoutes from './paymentAccountRoutes.js';
import adminReviewRoutes from './adminReviewRoutes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/roles', roleRoutes);
router.use('/categories', categoryRoutes);
router.use('/products', productRoutes);
router.use('/tables', tableRoutes);
router.use('/coupons', couponRoutes);
router.use('/addresses', addressRoutes);
router.use('/orders', orderRoutes);
router.use('/ingredients', ingredientRoutes);
router.use('/stock', stockRoutes);
router.use('/cash-transactions', cashRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/payment-accounts', paymentAccountRoutes);
router.use('/admin/reviews', adminReviewRoutes);

export default router;

