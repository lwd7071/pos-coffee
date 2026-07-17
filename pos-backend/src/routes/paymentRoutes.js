import express from 'express';
import * as momoController from '../controllers/momoController.js';

const router = express.Router();

// Mock middlewares
const authMiddleware = (req, res, next) => next();
const roleMiddleware = (roles) => (req, res, next) => next();

// Ticket 2: AIO Payment
router.post('/momo/create', authMiddleware, momoController.createOnlinePayment);

// Ticket 3: IPN Webhook (Public, no auth)
router.post('/momo/ipn', momoController.ipnCallback);

// Ticket 4: In-store QuickPay
router.post('/momo/quickpay', authMiddleware, roleMiddleware(['ADMIN', 'STAFF']), momoController.quickPay);

export default router;
