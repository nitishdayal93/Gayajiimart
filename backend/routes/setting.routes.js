import express from 'express';
import {
  getAdminSettings,
  updateAdminSettings,
  getPublicSettings
} from '../controllers/setting.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';
import { publicCache } from '../middleware/cache.middleware.js';

const router = express.Router();

// Public Customer Endpoints
router.get('/public', publicCache, getPublicSettings);
router.get('/settings/public', publicCache, getPublicSettings);

// Protected Admin Endpoints
router.get('/admin/settings', protect, authorize('admin', 'SUPER_ADMIN', 'ADMIN'), getAdminSettings);
router.patch('/admin/settings', protect, authorize('admin', 'SUPER_ADMIN', 'ADMIN'), updateAdminSettings);

export default router;
