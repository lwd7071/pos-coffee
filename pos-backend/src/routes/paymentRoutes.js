import express from 'express';
import * as momoController from '../controllers/momoController.js';

const router = express.Router();

// Mock middlewares
const authMiddleware = (req, res, next) => next();
const roleMiddleware = (roles) => (req, res, next) => next();

// Ticket 2: AIO Payment
router.post('/momo/create', authMiddleware, momoController.createOnlinePayment);

export default router;
