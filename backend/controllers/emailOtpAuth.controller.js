import User from '../models/user.model.js';
import generateToken from '../utils/generateToken.js';
import { createEmailOtpChallenge, verifyEmailOtpChallenge } from '../services/otp.service.js';

const EMAIL_REGEX = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;

/**
 * Sanitized user payload helper
 */
const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email || null,
  mobile: user.mobile || null,
  role: user.role,
  status: user.status,
  isEmailVerified: user.isEmailVerified || false,
  agentApprovalStatus: user.agentApprovalStatus || null,
  createdAt: user.createdAt,
});

// ==========================================
// 1. CUSTOMER EMAIL OTP ENDPOINTS
// ==========================================

/**
 * POST /api/auth/email/request-otp
 * Customer request for Email OTP
 */
export const requestCustomerEmailOtp = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email || !String(email).trim()) {
      return res.status(400).json({ success: false, message: 'Email address is required' });
    }

    const cleanEmail = String(email).trim().toLowerCase();

    if (!EMAIL_REGEX.test(cleanEmail)) {
      return res.status(400).json({ success: false, message: 'Please provide a valid email address' });
    }

    // Role Separation Check: If account exists and is Admin or Agent, enforce portal separation
    const existingUser = await User.findOne({ email: cleanEmail });

    if (existingUser) {
      const staffRoles = ['admin', 'ADMIN', 'SUPER_ADMIN', 'DELIVERY_AGENT', 'PRODUCT_MANAGER', 'ORDER_MANAGER', 'DELIVERY_MANAGER'];
      if (staffRoles.includes(existingUser.role)) {
        return res.status(403).json({
          success: false,
          message: 'This email is registered for staff access. Please use the appropriate portal.',
        });
      }

      if (existingUser.status === 'blocked') {
        return res.status(403).json({
          success: false,
          message: 'Your account has been deactivated. Please contact customer support.',
        });
      }
    }

    const result = await createEmailOtpChallenge({
      email: cleanEmail,
      panel: 'CUSTOMER',
      ip: req.ip,
    });

    return res.status(200).json({
      success: true,
      message: result.message,
      cooldownSeconds: result.cooldownSeconds,
      expiresInSeconds: result.expiresInSeconds,
    });
  } catch (error) {
    console.error('Customer Request Email OTP Error:', error.message);
    const status = error.statusCode || 400;
    return res.status(status).json({
      success: false,
      message: error.message || 'Failed to request verification code',
      cooldownRemaining: error.cooldownRemaining || 0,
    });
  }
};

/**
 * POST /api/auth/email/verify-otp
 * Customer verification of Email OTP
 */
export const verifyCustomerEmailOtp = async (req, res) => {
  try {
    const { email, otp, name } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ success: false, message: 'Email address and verification code are required' });
    }

    const cleanEmail = String(email).trim().toLowerCase();

    if (!EMAIL_REGEX.test(cleanEmail)) {
      return res.status(400).json({ success: false, message: 'Invalid email address format' });
    }

    // Verify OTP challenge atomically
    await verifyEmailOtpChallenge({
      email: cleanEmail,
      otp: String(otp).trim(),
      panel: 'CUSTOMER',
    });

    // Find or create customer
    let user = await User.findOne({ email: cleanEmail });

    if (user) {
      // Role protection: Customer panel must never authenticate admin or agent
      const staffRoles = ['admin', 'ADMIN', 'SUPER_ADMIN', 'DELIVERY_AGENT', 'PRODUCT_MANAGER', 'ORDER_MANAGER', 'DELIVERY_MANAGER'];
      if (staffRoles.includes(user.role)) {
        return res.status(403).json({
          success: false,
          message: 'Unauthorized role access for customer login.',
        });
      }

      if (user.status === 'blocked') {
        return res.status(403).json({
          success: false,
          message: 'Your account has been deactivated. Please contact support.',
        });
      }

      // Mark email as verified if not already
      if (!user.isEmailVerified) {
        user.isEmailVerified = true;
        await user.save();
      }
    } else {
      // New Customer Registration via Email OTP
      const customerName = name && String(name).trim() ? String(name).trim() : `Customer ${cleanEmail.split('@')[0]}`;
      user = await User.create({
        name: customerName,
        email: cleanEmail,
        role: 'CUSTOMER', // NEVER allowed to be admin or agent
        status: 'active',
        isEmailVerified: true,
        authProvider: 'email_otp',
      });
    }

    const token = generateToken(res, user._id, user.role);

    return res.status(200).json({
      success: true,
      message: 'Authenticated successfully',
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    console.error('Customer Verify Email OTP Error:', error.message);
    const status = error.statusCode || 400;
    return res.status(status).json({
      success: false,
      message: error.message || 'Verification code failed',
    });
  }
};

// ==========================================
// 2. SINGLE ADMIN EMAIL OTP ENDPOINTS
// ==========================================

/**
 * POST /api/auth/admin/request-email-otp
 * Dedicated Single Admin Email OTP Request
 */
export const requestAdminEmailOtp = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email || !String(email).trim()) {
      return res.status(400).json({ success: false, message: 'Admin email address is required' });
    }

    const cleanEmail = String(email).trim().toLowerCase();

    if (!EMAIL_REGEX.test(cleanEmail)) {
      return res.status(400).json({ success: false, message: 'Invalid email address format' });
    }

    // Verify against server-side ADMIN_EMAIL allowlist
    const configuredAdminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();

    if (!configuredAdminEmail || cleanEmail !== configuredAdminEmail) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: This email address is not authorized for administrator access.',
      });
    }

    // Verify database record and active status
    const adminUser = await User.findOne({ email: cleanEmail });

    if (!adminUser || !['admin', 'ADMIN', 'SUPER_ADMIN'].includes(adminUser.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: Store administrator account not found in database.',
      });
    }

    if (adminUser.status === 'blocked') {
      return res.status(403).json({
        success: false,
        message: 'Administrator account has been blocked.',
      });
    }

    const result = await createEmailOtpChallenge({
      email: cleanEmail,
      panel: 'ADMIN',
      ip: req.ip,
    });

    return res.status(200).json({
      success: true,
      message: 'Admin verification code sent to your authorized email address.',
      cooldownSeconds: result.cooldownSeconds,
      expiresInSeconds: result.expiresInSeconds,
    });
  } catch (error) {
    console.error('Admin Request Email OTP Error:', error.message);
    const status = error.statusCode || 400;
    return res.status(status).json({
      success: false,
      message: error.message || 'Failed to request admin verification code',
      cooldownRemaining: error.cooldownRemaining || 0,
    });
  }
};

/**
 * POST /api/auth/admin/verify-email-otp
 * Dedicated Single Admin Email OTP Verification
 */
export const verifyAdminEmailOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ success: false, message: 'Admin email and verification code are required' });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const configuredAdminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();

    if (!configuredAdminEmail || cleanEmail !== configuredAdminEmail) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: Identity mismatch for administrator access.',
      });
    }

    // Verify OTP challenge atomically
    await verifyEmailOtpChallenge({
      email: cleanEmail,
      otp: String(otp).trim(),
      panel: 'ADMIN',
    });

    const adminUser = await User.findOne({ email: cleanEmail });

    if (!adminUser || !['admin', 'ADMIN', 'SUPER_ADMIN'].includes(adminUser.role)) {
      return res.status(403).json({
        success: false,
        message: 'Administrator account not found.',
      });
    }

    if (adminUser.status === 'blocked') {
      return res.status(403).json({
        success: false,
        message: 'Administrator account has been blocked.',
      });
    }

    if (!adminUser.isEmailVerified) {
      adminUser.isEmailVerified = true;
      await adminUser.save();
    }

    const token = generateToken(res, adminUser._id, adminUser.role);

    return res.status(200).json({
      success: true,
      message: 'Admin authenticated successfully',
      token,
      user: sanitizeUser(adminUser),
    });
  } catch (error) {
    console.error('Admin Verify Email OTP Error:', error.message);
    const status = error.statusCode || 400;
    return res.status(status).json({
      success: false,
      message: error.message || 'Admin verification code verification failed',
    });
  }
};
