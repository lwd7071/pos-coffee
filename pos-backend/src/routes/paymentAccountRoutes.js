import express from 'express';
import * as paymentAccountController from '../controllers/paymentAccountController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { authorize } from '../middlewares/roleMiddleware.js';
import { uploadSingleImage } from '../middlewares/uploadMiddleware.js';
import { validateRequest } from '../middlewares/validateMiddleware.js';
import { createPaymentAccountSchema, updatePaymentAccountSchema } from '../validations/paymentAccountValidation.js';

const router = express.Router();

// Public / Staff / Admin active account lookup
router.get('/active', paymentAccountController.getActivePaymentAccount);

// Admin-only CRUD routes
router.get('/', protect, authorize('ADMIN'), paymentAccountController.getPaymentAccounts);
router.post(
  '/',
  protect,
  authorize('ADMIN'),
  uploadSingleImage('image'),
  validateRequest(createPaymentAccountSchema),
  paymentAccountController.createPaymentAccount
);
router.put(
  '/:id',
  protect,
  authorize('ADMIN'),
  uploadSingleImage('image'),
  validateRequest(updatePaymentAccountSchema),
  paymentAccountController.updatePaymentAccount
);
router.delete(
  '/:id',
  protect,
  authorize('ADMIN'),
  paymentAccountController.deletePaymentAccount
);

export default router;

