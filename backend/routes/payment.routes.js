import express from 'express';
import {
  getPaymentConfig,
  createRazorpayOrder,
  verifyRazorpayPayment,
  handleRazorpayWebhook,
  getPaymentTransactionsAdmin,
  getPaymentByIdAdmin,
  processRefundAdmin,
  updatePaymentStatusAdmin
} from '../controllers/payment.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';

import { paymentLimiter, adminLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

const allowedAdminRoles = ['admin', 'SUPER_ADMIN', 'ORDER_MANAGER'];

// Public/Customer Payment Status Config
router.get('/config', getPaymentConfig);

// Customer Routes (Protected by auth)
router.post('/razorpay/order', protect, paymentLimiter, createRazorpayOrder);
router.post('/razorpay/verify', protect, paymentLimiter, verifyRazorpayPayment);

// Webhook Route
router.post('/razorpay/webhook', handleRazorpayWebhook);

// Admin Routes (Supports /api/payments/admin and /api/admin/payments)
router.get('/admin', protect, authorize(...allowedAdminRoles), adminLimiter, getPaymentTransactionsAdmin);
router.get('/admin/transactions', protect, authorize(...allowedAdminRoles), adminLimiter, getPaymentTransactionsAdmin);
router.get('/admin/:id', protect, authorize(...allowedAdminRoles), adminLimiter, getPaymentByIdAdmin);
router.post('/admin/:id/refund', protect, authorize(...allowedAdminRoles), adminLimiter, processRefundAdmin);
router.patch('/admin/:id/status', protect, authorize(...allowedAdminRoles), adminLimiter, updatePaymentStatusAdmin);

// Root Router Endpoints (when mounted under /api/admin/payments)
router.get('/', protect, authorize(...allowedAdminRoles), adminLimiter, getPaymentTransactionsAdmin);
router.get('/:id', protect, authorize(...allowedAdminRoles), adminLimiter, getPaymentByIdAdmin);
router.post('/:id/refund', protect, authorize(...allowedAdminRoles), adminLimiter, processRefundAdmin);
router.patch('/:id/status', protect, authorize(...allowedAdminRoles), adminLimiter, updatePaymentStatusAdmin);

export default router;

