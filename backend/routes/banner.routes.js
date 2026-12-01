import express from 'express';
import {
  getBanners,
  getBannersAdmin,
  getBannerByIdAdmin,
  createBannerAdmin,
  updateBannerAdmin,
  toggleBannerStatusAdmin,
  deleteBannerAdmin
} from '../controllers/banner.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';
import { publicCache } from '../middleware/cache.middleware.js';

const router = express.Router();

// Public endpoint for customer homepage
router.get('/', publicCache, getBanners);

// Protected Admin Routes middleware
const adminAuth = [protect, authorize('admin', 'SUPER_ADMIN', 'ADMIN', 'PRODUCT_MANAGER')];

// When mounted at /api/coupons or /api/banners with /admin path
router.get('/admin', adminAuth, getBannersAdmin);
router.get('/admin/:id', adminAuth, getBannerByIdAdmin);
router.post('/admin', adminAuth, createBannerAdmin);
router.put('/admin/:id', adminAuth, updateBannerAdmin);
router.patch('/admin/:id/status', adminAuth, toggleBannerStatusAdmin);
router.delete('/admin/:id', adminAuth, deleteBannerAdmin);

// When mounted directly at /api/admin/banners
router.get('/list', adminAuth, getBannersAdmin);
router.get('/:id', adminAuth, getBannerByIdAdmin);
router.post('/', adminAuth, createBannerAdmin);
router.put('/:id', adminAuth, updateBannerAdmin);
router.patch('/:id/status', adminAuth, toggleBannerStatusAdmin);
router.delete('/:id', adminAuth, deleteBannerAdmin);

export default router;
