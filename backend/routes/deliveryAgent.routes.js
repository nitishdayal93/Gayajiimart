import express from 'express';
import {
  getAssignedOrders,
  getAssignedOrderById,
  updateDeliveryStatus
} from '../controllers/deliveryAgent.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';

const router = express.Router();

// All delivery agent routes require authenticated user with role DELIVERY_AGENT
router.use(protect, authorize('DELIVERY_AGENT'));

// GET /api/agent/orders         — List orders assigned to authenticated agent
router.get('/orders', getAssignedOrders);

// GET /api/agent/orders/:id     — Order details for assigned order
router.get('/orders/:id', getAssignedOrderById);

// PUT /api/agent/orders/:id/status — Update delivery status
router.put('/orders/:id/status', updateDeliveryStatus);

export default router;

