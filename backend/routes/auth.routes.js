import express from 'express';
import {
  registerUser,
  loginUser,
  adminLogin,
  getUserProfile,
  updateUserProfile,
  changePassword,
  logoutUser,
  getAdminUsers,
} from '../controllers/auth.controller.js';
import {
  requestCustomerOtp,
  verifyCustomerOtp,
  requestAdminOtp,
  verifyAdminOtp,
  requestAgentOtp,
  verifyAgentOtp,
} from '../controllers/otpAuth.controller.js';
import {
  requestCustomerEmailOtp,
  verifyCustomerEmailOtp,
  requestAdminEmailOtp,
  verifyAdminEmailOtp,
} from '../controllers/emailOtpAuth.controller.js';
import {
  agentLogin,
  agentChangePassword,
} from '../controllers/agentAuth.controller.js';
import {
  googleCustomerAuth,
  googleAdminAuth,
} from '../controllers/googleAuth.controller.js';
import { protect, authorize } from '../middleware/auth.middleware.js';

import { authLimiter, sensitiveActionLimiter, adminLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

// Email OTP Authentication Endpoints (Customer & Single Admin)
router.post('/email/request-otp', authLimiter, requestCustomerEmailOtp);
router.post('/email/verify-otp', authLimiter, verifyCustomerEmailOtp);

router.post('/admin/request-email-otp', authLimiter, requestAdminEmailOtp);
router.post('/admin/verify-email-otp', authLimiter, verifyAdminEmailOtp);

// Google Sign-In Endpoints (Customer & Strict Single Admin)
router.post('/google/customer', authLimiter, googleCustomerAuth);
router.post('/google/admin', authLimiter, googleAdminAuth);

// Delivery Agent Password-based Authentication
router.post('/agent/login', authLimiter, agentLogin);
router.put('/agent/change-password', protect, sensitiveActionLimiter, agentChangePassword);

// Primary Customer Mobile Number + OTP Authentication Endpoints
router.post('/request-otp', authLimiter, requestCustomerOtp);
router.post('/verify-otp', authLimiter, verifyCustomerOtp);

// Single Admin Mobile OTP Authentication Endpoints
router.post('/admin/request-otp', authLimiter, requestAdminOtp);
router.post('/admin/verify-otp', authLimiter, verifyAdminOtp);

// Delivery Agent Mobile OTP Endpoints (Preserved)
router.post('/agent/request-otp', authLimiter, requestAgentOtp);
router.post('/agent/verify-otp', authLimiter, verifyAgentOtp);

// Preserved Legacy Endpoints for safe backward compatibility and transition
router.post('/register', authLimiter, registerUser);
router.post('/login', authLimiter, loginUser);
router.post('/admin/login', authLimiter, adminLogin);
router.post('/logout', logoutUser);

router.get('/me', protect, getUserProfile);
router.put('/profile', protect, sensitiveActionLimiter, updateUserProfile);
router.put('/change-password', protect, sensitiveActionLimiter, changePassword);

router.get('/admin/users', protect, authorize('admin', 'SUPER_ADMIN'), adminLimiter, getAdminUsers);

export default router;
