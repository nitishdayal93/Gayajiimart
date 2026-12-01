import express from 'express';
import {
  getProducts,
  getProductByIdOrSlug,
  getGayaSpecials,
  getAllProductsAdmin,
  createProduct,
  updateProduct,
  toggleProductStatusAdmin,
  deleteProduct
} from '../controllers/product.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';

import { searchLimiter, adminLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

// Public customer routes
router.get('/', searchLimiter, getProducts);
router.get('/gaya-specials', searchLimiter, getGayaSpecials);
router.get('/:idOrSlug', searchLimiter, getProductByIdOrSlug);

// Admin routes
router.get('/admin/all', protect, authorize('admin', 'SUPER_ADMIN', 'PRODUCT_MANAGER'), adminLimiter, getAllProductsAdmin);
router.post('/admin', protect, authorize('admin', 'SUPER_ADMIN', 'PRODUCT_MANAGER'), adminLimiter, createProduct);
router.put('/admin/:id', protect, authorize('admin', 'SUPER_ADMIN', 'PRODUCT_MANAGER'), adminLimiter, updateProduct);
router.patch('/admin/:id/status', protect, authorize('admin', 'SUPER_ADMIN', 'PRODUCT_MANAGER'), adminLimiter, toggleProductStatusAdmin);
router.delete('/admin/:id', protect, authorize('admin', 'SUPER_ADMIN', 'PRODUCT_MANAGER'), adminLimiter, deleteProduct);

export default router;
