import express from 'express';
import {
  getActiveCategories,
  getCategoryBySlug,
  getAllCategoriesAdmin,
  createCategory,
  updateCategory,
  deleteCategory,
  toggleCategoryStatus,
} from '../controllers/category.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';

import { searchLimiter, adminLimiter } from '../middleware/rateLimiter.js';
import { publicCache } from '../middleware/cache.middleware.js';

const router = express.Router();

// Public Customer Category Endpoints
router.get('/categories', searchLimiter, publicCache, getActiveCategories);
router.get('/categories/:slug', searchLimiter, publicCache, getCategoryBySlug);

// Protected Admin Category Endpoints
router.get('/admin/categories', protect, authorize('admin', 'SUPER_ADMIN', 'ADMIN', 'PRODUCT_MANAGER'), adminLimiter, getAllCategoriesAdmin);
router.post('/admin/categories', protect, authorize('admin', 'SUPER_ADMIN', 'ADMIN', 'PRODUCT_MANAGER'), adminLimiter, createCategory);
router.put('/admin/categories/:id', protect, authorize('admin', 'SUPER_ADMIN', 'ADMIN', 'PRODUCT_MANAGER'), adminLimiter, updateCategory);
router.delete('/admin/categories/:id', protect, authorize('admin', 'SUPER_ADMIN', 'ADMIN', 'PRODUCT_MANAGER'), adminLimiter, deleteCategory);
router.patch('/admin/categories/:id/status', protect, authorize('admin', 'SUPER_ADMIN', 'ADMIN', 'PRODUCT_MANAGER'), adminLimiter, toggleCategoryStatus);

export default router;
