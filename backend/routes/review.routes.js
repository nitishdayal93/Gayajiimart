import express from 'express';
import {
  getProductReviews,
  createReview,
  getReviewsAdmin,
  getReviewByIdAdmin,
  approveReviewAdmin,
  rejectReviewAdmin,
  deleteReviewAdmin
} from '../controllers/review.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';

const router = express.Router();

const allowedAdminRoles = ['admin', 'SUPER_ADMIN', 'PRODUCT_MANAGER'];

// Public Routes
router.get('/product/:productId', getProductReviews);

// Customer Review Submission Route
router.post('/', protect, createReview);

// Admin Routes (Supports /api/reviews/admin and /api/admin/reviews)
router.get('/admin', protect, authorize(...allowedAdminRoles), getReviewsAdmin);
router.get('/admin/:id', protect, authorize(...allowedAdminRoles), getReviewByIdAdmin);
router.patch('/admin/:id/approve', protect, authorize(...allowedAdminRoles), approveReviewAdmin);
router.patch('/admin/:id/reject', protect, authorize(...allowedAdminRoles), rejectReviewAdmin);
router.delete('/admin/:id', protect, authorize(...allowedAdminRoles), deleteReviewAdmin);

// Root Router Endpoints (when mounted under /api/admin/reviews)
router.get('/', protect, authorize(...allowedAdminRoles), getReviewsAdmin);
router.get('/:id', protect, authorize(...allowedAdminRoles), getReviewByIdAdmin);
router.patch('/:id/approve', protect, authorize(...allowedAdminRoles), approveReviewAdmin);
router.patch('/:id/reject', protect, authorize(...allowedAdminRoles), rejectReviewAdmin);
router.delete('/:id', protect, authorize(...allowedAdminRoles), deleteReviewAdmin);

export default router;
