import express from 'express';
import {
  getCouponsAdmin,
  getCouponByIdAdmin,
  createCouponAdmin,
  updateCouponAdmin,
  toggleCouponStatusAdmin,
  deleteCouponAdmin
} from '../controllers/coupon.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';

const router = express.Router();

router.use(protect, authorize('admin', 'SUPER_ADMIN', 'ADMIN', 'PRODUCT_MANAGER', 'ORDER_MANAGER'));

// Standard admin coupon routes mounted at /api/coupons/admin AND /api/admin/coupons
router.get('/admin', getCouponsAdmin);
router.get('/admin/:id', getCouponByIdAdmin);
router.post('/admin', createCouponAdmin);
router.put('/admin/:id', updateCouponAdmin);
router.patch('/admin/:id/status', toggleCouponStatusAdmin);
router.delete('/admin/:id', deleteCouponAdmin);

// Root level aliases if mounted under /api/admin/coupons
router.get('/', getCouponsAdmin);
router.get('/:id', getCouponByIdAdmin);
router.post('/', createCouponAdmin);
router.put('/:id', updateCouponAdmin);
router.patch('/:id/status', toggleCouponStatusAdmin);
router.delete('/:id', deleteCouponAdmin);

export default router;
