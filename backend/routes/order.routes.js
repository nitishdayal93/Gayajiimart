import express from 'express';
import {
  createOrder,
  getUserOrders,
  getOrderById,
  cancelOrder,
  getAllOrdersAdmin,
  updateOrderStatusAdmin,
  updatePaymentStatusAdmin,
  assignDeliveryAgentAdmin
} from '../controllers/order.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';

import { orderLimiter, adminLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

router.use(protect);

// Customer Order Routes
router.post('/', orderLimiter, createOrder);
router.get('/my-orders', getUserOrders);
router.get('/:id', getOrderById);
router.put('/:id/cancel', cancelOrder);

// Admin Order Routes
router.get('/admin/all', authorize('admin', 'SUPER_ADMIN', 'ADMIN', 'ORDER_MANAGER', 'DELIVERY_MANAGER'), adminLimiter, getAllOrdersAdmin);
router.put('/admin/:id/status', authorize('admin', 'SUPER_ADMIN', 'ADMIN', 'ORDER_MANAGER'), adminLimiter, updateOrderStatusAdmin);
router.put('/admin/:id/payment', authorize('admin', 'SUPER_ADMIN', 'ADMIN', 'ORDER_MANAGER'), adminLimiter, updatePaymentStatusAdmin);
router.put('/admin/:id/assign', authorize('admin', 'SUPER_ADMIN', 'ADMIN', 'ORDER_MANAGER', 'DELIVERY_MANAGER'), adminLimiter, assignDeliveryAgentAdmin);

export default router;
