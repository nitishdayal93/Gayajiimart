import express from 'express';
import {
  getInventory,
  updateStock,
  getStockHistory
} from '../controllers/inventory.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';

const router = express.Router();

router.use(protect, authorize('admin', 'SUPER_ADMIN', 'PRODUCT_MANAGER', 'ORDER_MANAGER'));

router.get('/', getInventory);
router.get('/history', getStockHistory);
router.patch('/:productId/stock', updateStock);
router.put('/:productId/stock', updateStock);

export default router;
