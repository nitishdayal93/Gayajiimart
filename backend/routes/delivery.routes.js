import express from 'express';
import {
  checkPincodeServiceable,
  getDeliveryAreasAdmin,
  getDeliveryAreaByIdAdmin,
  createDeliveryAreaAdmin,
  updateDeliveryAreaAdmin,
  toggleDeliveryAreaStatusAdmin,
  deleteDeliveryAreaAdmin
} from '../controllers/delivery.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';

const router = express.Router();

const allowedAdminRoles = ['admin', 'SUPER_ADMIN', 'DELIVERY_MANAGER'];

// Public Serviceability Check Route
router.get('/check', checkPincodeServiceable);
router.get('/check/:pincode', checkPincodeServiceable);

// Admin Routes (Supports /api/delivery/admin and /api/admin/delivery)
router.get('/admin', protect, authorize(...allowedAdminRoles), getDeliveryAreasAdmin);
router.post('/admin', protect, authorize(...allowedAdminRoles), createDeliveryAreaAdmin);
router.get('/admin/:id', protect, authorize(...allowedAdminRoles), getDeliveryAreaByIdAdmin);
router.put('/admin/:id', protect, authorize(...allowedAdminRoles), updateDeliveryAreaAdmin);
router.patch('/admin/:id/status', protect, authorize(...allowedAdminRoles), toggleDeliveryAreaStatusAdmin);
router.delete('/admin/:id', protect, authorize(...allowedAdminRoles), deleteDeliveryAreaAdmin);

// Root Router Endpoints (when mounted under /api/admin/delivery)
router.get('/', protect, authorize(...allowedAdminRoles), getDeliveryAreasAdmin);
router.post('/', protect, authorize(...allowedAdminRoles), createDeliveryAreaAdmin);
router.get('/:id', protect, authorize(...allowedAdminRoles), getDeliveryAreaByIdAdmin);
router.put('/:id', protect, authorize(...allowedAdminRoles), updateDeliveryAreaAdmin);
router.patch('/:id/status', protect, authorize(...allowedAdminRoles), toggleDeliveryAreaStatusAdmin);
router.delete('/:id', protect, authorize(...allowedAdminRoles), deleteDeliveryAreaAdmin);

export default router;
