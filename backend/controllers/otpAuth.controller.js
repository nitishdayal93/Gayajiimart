import User from '../models/user.model.js';
import generateToken from '../utils/generateToken.js';
import { normalizeIndianPhone, getPhoneLookupVariants, isValidIndianPhone } from '../utils/phone.util.js';
import { createOtpChallenge, verifyOtpChallenge } from '../services/otp.service.js';

/**
 * Helper to get clean sanitized user object
 */
const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email || null,
  mobile: user.mobile,
  role: user.role,
  status: user.status,
  agentApprovalStatus: user.agentApprovalStatus || null,
  createdAt: user.createdAt,
});

// ==========================================
// 1. CUSTOMER AUTHENTICATION ENDPOINTS
// ==========================================

/**
 * POST /api/auth/request-otp
 * Customer request for OTP over SMS or WhatsApp
 */
export const requestCustomerOtp = async (req, res) => {
  try {
    const { phone, channel = 'sms' } = req.body;

    if (!phone) {
      return res.status(400).json({ success: false, message: 'Mobile number is required' });
    }

    const normalizedPhone = normalizeIndianPhone(phone);
    const validChannels = ['sms', 'whatsapp'];
    const chosenChannel = validChannels.includes(channel?.toLowerCase()) ? channel.toLowerCase() : 'sms';

    // Verify role separation: If account exists and is Admin or Agent, enforce portal separation
    const existingUser = await User.findOne({
      mobile: { $in: getPhoneLookupVariants(normalizedPhone) },
    });

    if (existingUser) {
      const staffRoles = ['admin', 'ADMIN', 'SUPER_ADMIN', 'DELIVERY_AGENT', 'PRODUCT_MANAGER', 'ORDER_MANAGER', 'DELIVERY_MANAGER'];
      if (staffRoles.includes(existingUser.role)) {
        return res.status(403).json({
          success: false,
          message: 'This mobile number is registered for staff access. Please use the appropriate portal.',
        });
      }

      if (existingUser.status === 'blocked') {
        return res.status(403).json({
          success: false,
          message: 'Your account has been deactivated. Please contact customer support.',
        });
      }
    }

    const result = await createOtpChallenge({
      phone: normalizedPhone,
      panel: 'CUSTOMER',
      channel: chosenChannel,
      ip: req.ip,
    });

    return res.status(200).json({
      success: true,
      message: result.message,
      channel: result.channel,
      cooldownSeconds: result.cooldownSeconds,
    });
  } catch (error) {
    console.error('Customer Request OTP Error:', error.message);
    const status = error.statusCode || 400;
    return res.status(status).json({
      success: false,
      message: error.message || 'Failed to request OTP',
      cooldownRemaining: error.cooldownRemaining || 0,
    });
  }
};

/**
 * POST /api/auth/verify-otp
 * Customer verification of OTP
 */
export const verifyCustomerOtp = async (req, res) => {
  try {
    const { phone, otp, name } = req.body;

    if (!phone || !otp) {
      return res.status(400).json({ success: false, message: 'Mobile number and OTP are required' });
    }

    const normalizedPhone = normalizeIndianPhone(phone);

    // Verify OTP challenge
    await verifyOtpChallenge({
      phone: normalizedPhone,
      otp: String(otp).trim(),
      panel: 'CUSTOMER',
    });

    // Find or create customer
    let user = await User.findOne({
      mobile: { $in: getPhoneLookupVariants(normalizedPhone) },
    });

    if (user) {
      // Security check: Customer panel must never authenticate admin or agent
      if (user.role !== 'CUSTOMER' && user.role !== 'user') {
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

      // Normalize phone format in DB if was legacy 10-digit
      if (user.mobile !== normalizedPhone) {
        user.mobile = normalizedPhone;
        await user.save();
      }
    } else {
      // New Customer Registration via OTP
      const customerName = name && String(name).trim() ? String(name).trim() : `Customer ${normalizedPhone.slice(-4)}`;
      user = await User.create({
        name: customerName,
        mobile: normalizedPhone,
        role: 'CUSTOMER', // NEVER allowed to be admin or agent
        status: 'active',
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
    console.error('Customer Verify OTP Error:', error.message);
    const status = error.statusCode || 400;
    return res.status(status).json({
      success: false,
      message: error.message || 'OTP verification failed',
    });
  }
};

// ==========================================
// 2. SINGLE ADMIN AUTHENTICATION ENDPOINTS
// ==========================================

/**
 * POST /api/auth/admin/request-otp
 * Dedicated Single Admin OTP Request
 */
export const requestAdminOtp = async (req, res) => {
  try {
    const { phone, channel = 'sms' } = req.body;

    if (!phone) {
      return res.status(400).json({ success: false, message: 'Admin mobile number is required' });
    }

    const normalizedPhone = normalizeIndianPhone(phone);
    const chosenChannel = channel === 'whatsapp' ? 'whatsapp' : 'sms';

    // Verify against server-side ADMIN_PHONE allowlist
    const configuredAdminPhone = process.env.ADMIN_PHONE ? normalizeIndianPhone(process.env.ADMIN_PHONE) : null;
    if (!configuredAdminPhone || normalizedPhone !== configuredAdminPhone) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: This mobile number is not authorized for administrator access.',
      });
    }

    // Verify database record and active status
    const adminUser = await User.findOne({
      mobile: { $in: getPhoneLookupVariants(normalizedPhone) },
    });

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

    const result = await createOtpChallenge({
      phone: normalizedPhone,
      panel: 'ADMIN',
      channel: chosenChannel,
      ip: req.ip,
    });

    return res.status(200).json({
      success: true,
      message: result.message,
      channel: result.channel,
      cooldownSeconds: result.cooldownSeconds,
    });
  } catch (error) {
    console.error('Admin Request OTP Error:', error.message);
    const status = error.statusCode || 400;
    return res.status(status).json({
      success: false,
      message: error.message || 'Failed to request admin OTP',
      cooldownRemaining: error.cooldownRemaining || 0,
    });
  }
};

/**
 * POST /api/auth/admin/verify-otp
 * Dedicated Single Admin OTP Verification
 */
export const verifyAdminOtp = async (req, res) => {
  try {
    const { phone, otp } = req.body;

    if (!phone || !otp) {
      return res.status(400).json({ success: false, message: 'Admin mobile and OTP are required' });
    }

    const normalizedPhone = normalizeIndianPhone(phone);
    const configuredAdminPhone = process.env.ADMIN_PHONE ? normalizeIndianPhone(process.env.ADMIN_PHONE) : null;

    if (!configuredAdminPhone || normalizedPhone !== configuredAdminPhone) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: Identity mismatch for administrator access.',
      });
    }

    // Verify OTP challenge
    await verifyOtpChallenge({
      phone: normalizedPhone,
      otp: String(otp).trim(),
      panel: 'ADMIN',
    });

    const adminUser = await User.findOne({
      mobile: { $in: getPhoneLookupVariants(normalizedPhone) },
    });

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

    // Normalize phone format if legacy
    if (adminUser.mobile !== normalizedPhone) {
      adminUser.mobile = normalizedPhone;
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
    console.error('Admin Verify OTP Error:', error.message);
    const status = error.statusCode || 400;
    return res.status(status).json({
      success: false,
      message: error.message || 'Admin OTP verification failed',
    });
  }
};

// ==========================================
// 3. DELIVERY AGENT AUTHENTICATION ENDPOINTS (MOBILE NUMBER + OTP ONLY)
// ==========================================

/**
 * POST /api/auth/agent/request-otp
 * Delivery Agent OTP Request
 */
export const requestAgentOtp = async (req, res) => {
  try {
    const { phone, channel = 'sms' } = req.body;

    if (!phone) {
      return res.status(400).json({ success: false, message: 'Agent mobile number is required' });
    }

    const normalizedPhone = normalizeIndianPhone(phone);
    const chosenChannel = channel === 'whatsapp' ? 'whatsapp' : 'sms';

    // Verify that agent account exists in database
    const agent = await User.findOne({
      mobile: { $in: getPhoneLookupVariants(normalizedPhone) },
      role: 'DELIVERY_AGENT',
    });

    if (!agent) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: No delivery agent account found with this mobile number.',
      });
    }

    // Lifecycle check: DEACTIVATED, BLOCKED, REJECTED, PENDING
    if (agent.isDeleted || agent.status === 'deactivated' || agent.agentApprovalStatus === 'DEACTIVATED') {
      return res.status(403).json({
        success: false,
        message: 'Access denied: Your delivery agent account has been deactivated. Please contact store management.',
      });
    }

    if (agent.status === 'blocked' || agent.agentApprovalStatus === 'BLOCKED') {
      return res.status(403).json({
        success: false,
        message: 'Your delivery agent account has been blocked. Please contact store management.',
      });
    }

    if (agent.agentApprovalStatus === 'REJECTED') {
      return res.status(403).json({
        success: false,
        message: 'Your delivery agent account registration was rejected by store management.',
      });
    }

    if (agent.agentApprovalStatus === 'PENDING' || !agent.agentApprovalStatus) {
      return res.status(403).json({
        success: false,
        message: 'Your agent account is pending administrator approval. Please wait for approval before logging in.',
      });
    }

    // Only APPROVED or ACTIVE agents can proceed to request login OTP
    if (agent.agentApprovalStatus !== 'APPROVED' && agent.agentApprovalStatus !== 'ACTIVE') {
      return res.status(403).json({
        success: false,
        message: 'Agent account is not active.',
      });
    }

    const result = await createOtpChallenge({
      phone: normalizedPhone,
      panel: 'DELIVERY_AGENT',
      channel: chosenChannel,
      ip: req.ip,
    });

    return res.status(200).json({
      success: true,
      message: result.message,
      channel: result.channel,
      cooldownSeconds: result.cooldownSeconds,
    });
  } catch (error) {
    console.error('Agent Request OTP Error:', error.message);
    const status = error.statusCode || 400;
    return res.status(status).json({
      success: false,
      message: error.message || 'Failed to request agent OTP',
      cooldownRemaining: error.cooldownRemaining || 0,
    });
  }
};

/**
 * POST /api/auth/agent/verify-otp
 * Delivery Agent OTP Verification
 */
export const verifyAgentOtp = async (req, res) => {
  try {
    const { phone, otp } = req.body;

    if (!phone || !otp) {
      return res.status(400).json({ success: false, message: 'Agent mobile and OTP are required' });
    }

    const normalizedPhone = normalizeIndianPhone(phone);

    // Verify OTP challenge (separate DELIVERY_AGENT panel)
    await verifyOtpChallenge({
      phone: normalizedPhone,
      otp: String(otp).trim(),
      panel: 'DELIVERY_AGENT',
    });

    const agent = await User.findOne({
      mobile: { $in: getPhoneLookupVariants(normalizedPhone) },
      role: 'DELIVERY_AGENT',
    });

    if (!agent) {
      return res.status(403).json({
        success: false,
        message: 'Delivery agent record not found.',
      });
    }

    // Mark mobile number as verified upon successful OTP match
    agent.isMobileVerified = true;
    if (agent.mobile !== normalizedPhone) {
      agent.mobile = normalizedPhone;
    }
    await agent.save();

    // Check deactivated
    if (agent.isDeleted || agent.status === 'deactivated' || agent.agentApprovalStatus === 'DEACTIVATED') {
      return res.status(403).json({
        success: false,
        message: 'Your delivery agent account has been deactivated.',
      });
    }

    // Check blocked
    if (agent.status === 'blocked' || agent.agentApprovalStatus === 'BLOCKED') {
      return res.status(403).json({
        success: false,
        message: 'Your delivery agent account has been blocked.',
      });
    }

    // Check rejected
    if (agent.agentApprovalStatus === 'REJECTED') {
      return res.status(403).json({
        success: false,
        message: 'Your delivery agent account registration was rejected by store management.',
      });
    }

    // Check admin approval
    if (agent.agentApprovalStatus === 'PENDING' || !agent.agentApprovalStatus) {
      return res.status(403).json({
        success: false,
        message: 'Your agent account is pending administrator approval. Please wait for approval before logging in.',
        isMobileVerified: true,
      });
    }

    // Check active status
    if (agent.status !== 'active' || (agent.agentApprovalStatus !== 'APPROVED' && agent.agentApprovalStatus !== 'ACTIVE')) {
      return res.status(403).json({
        success: false,
        message: 'Agent account is not in an approved/active status.',
        isMobileVerified: true,
      });
    }

    const token = generateToken(res, agent._id, agent.role);

    return res.status(200).json({
      success: true,
      message: 'Agent authenticated successfully',
      token,
      user: sanitizeUser(agent),
    });
  } catch (error) {
    console.error('Agent Verify OTP Error:', error.message);
    const status = error.statusCode || 400;
    return res.status(status).json({
      success: false,
      message: error.message || 'Agent OTP verification failed',
    });
  }
};

