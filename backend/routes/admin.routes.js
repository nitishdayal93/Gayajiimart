import express from 'express';
import {
  getDashboardStats,
  getInventoryStats,
  updateStockQuantity,
  getCustomersAdmin,
  getCustomerDetailAdmin,
  toggleCustomerStatusAdmin,
  getReportsCSV
} from '../controllers/admin.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';

import { adminLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

router.use(protect, authorize('admin', 'SUPER_ADMIN', 'PRODUCT_MANAGER', 'ORDER_MANAGER'), adminLimiter);

router.get('/dashboard', getDashboardStats);
router.get('/inventory', getInventoryStats);
router.put('/inventory/:productId/stock', updateStockQuantity);
router.get('/customers', getCustomersAdmin);
router.get('/customers/:userId', getCustomerDetailAdmin);
router.put('/customers/:userId/status', toggleCustomerStatusAdmin);
router.patch('/customers/:userId/status', toggleCustomerStatusAdmin);
router.get('/reports/csv', getReportsCSV);

export default router;
