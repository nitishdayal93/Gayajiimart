import User from '../models/user.model.js';
import { verifyGoogleToken } from '../services/googleAuth.service.js';
import generateToken from '../utils/generateToken.js';
import AuditLog from '../models/auditLog.model.js';

const STAFF_ROLES = [
  'admin',
  'ADMIN',
  'SUPER_ADMIN',
  'DELIVERY_AGENT',
  'PRODUCT_MANAGER',
  'ORDER_MANAGER',
  'DELIVERY_MANAGER',
];

/**
 * POST /api/auth/google/customer
 * Customer Google Sign-In & Safe Account Linking
 * Strictly assigns/preserves CUSTOMER role only.
 */
export const googleCustomerAuth = async (req, res) => {
  try {
    const { idToken, credential } = req.body;
    const tokenToVerify = idToken || credential;

    if (!tokenToVerify) {
      return res.status(400).json({
        success: false,
        message: 'Google ID token or credential is required.',
      });
    }

    // 1. Authoritative Backend Token Verification
    const googleProfile = await verifyGoogleToken(tokenToVerify);
    const { sub, email, name, picture } = googleProfile;

    // 2. Check if a user already exists with this Google sub
    let user = await User.findOne({ googleSub: sub });

    if (user) {
      // Deactivated / blocked check
      if (user.status === 'blocked') {
        return res.status(403).json({
          success: false,
          message: 'Your account has been deactivated. Please contact customer support.',
        });
      }

      // Ensure staff accounts cannot log in through customer Google portal
      if (STAFF_ROLES.includes(user.role)) {
        return res.status(403).json({
          success: false,
          message: 'This email is registered for staff access. Please use the appropriate portal.',
        });
      }

      // Ensure role remains strictly CUSTOMER
      user.role = 'CUSTOMER';
      user.isEmailVerified = true;
      await user.save();

      const jwtToken = generateToken(res, user._id, user.role);

      return res.status(200).json({
        success: true,
        message: 'Customer Google sign-in successful',
        token: jwtToken,
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          mobile: user.mobile,
          role: user.role,
          status: user.status,
          createdAt: user.createdAt,
        },
      });
    }

    // 3. Check if user already exists with this verified email
    user = await User.findOne({ email });

    if (user) {
      // Deactivated / blocked check
      if (user.status === 'blocked') {
        return res.status(403).json({
          success: false,
          message: 'Your account has been deactivated. Please contact customer support.',
        });
      }

      // Check if this email belongs to a staff or delivery agent account
      if (STAFF_ROLES.includes(user.role)) {
        return res.status(403).json({
          success: false,
          message: 'This email is registered for staff access. Please use the appropriate portal.',
        });
      }

      // Safely link Google identity to existing customer record
      // Preserves existing _id, orders, carts, addresses, and history
      user.googleSub = sub;
      user.isEmailVerified = true;
      if (!user.name || user.name === 'User') {
        user.name = name;
      }
      await user.save();

      const jwtToken = generateToken(res, user._id, user.role);

      return res.status(200).json({
        success: true,
        message: 'Google identity linked to existing customer account',
        token: jwtToken,
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          mobile: user.mobile,
          role: user.role,
          status: user.status,
          createdAt: user.createdAt,
        },
      });
    }

    // 4. Create new Customer account
    user = await User.create({
      name: name || 'Google Customer',
      email: email,
      googleSub: sub,
      role: 'CUSTOMER', // Strictly forced server-side
      status: 'active',
      isEmailVerified: true,
      authProvider: 'google',
    });

    const jwtToken = generateToken(res, user._id, user.role);

    return res.status(200).json({
      success: true,
      message: 'Customer account created via Google Sign-In',
      token: jwtToken,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        role: user.role,
        status: user.status,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error('googleCustomerAuth Error:', error.message);
    const statusCode = error.status || 500;
    return res.status(statusCode).json({
      success: false,
      message: error.message || 'Google authentication failed.',
    });
  }
};

/**
 * POST /api/auth/google/admin
 * Admin Google Sign-In
 * Strictly checks against backend ADMIN_EMAIL environment variable.
 */
export const googleAdminAuth = async (req, res) => {
  try {
    const { idToken, credential } = req.body;
    const tokenToVerify = idToken || credential;

    if (!tokenToVerify) {
      return res.status(400).json({
        success: false,
        message: 'Google ID token or credential is required.',
      });
    }

    // 1. Authoritative Backend Token Verification
    const googleProfile = await verifyGoogleToken(tokenToVerify);
    const { sub, email, name } = googleProfile;

    // 2. Strict Single-Admin Identity Enforcement
    const configuredAdminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    if (!configuredAdminEmail) {
      return res.status(500).json({
        success: false,
        message: 'Server configuration error: ADMIN_EMAIL is not configured.',
      });
    }

    if (email !== configuredAdminEmail) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: This Google account is not authorized for administrator access.',
      });
    }

    // 3. Verify Existing Authorized Admin in Database
    let adminUser = await User.findOne({
      email: configuredAdminEmail,
      role: { $in: ['admin', 'ADMIN', 'SUPER_ADMIN'] },
    });

    if (!adminUser) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: No authorized administrator account exists in database for this email.',
      });
    }

    if (adminUser.status === 'blocked') {
      return res.status(403).json({
        success: false,
        message: 'Access denied: This administrator account has been deactivated.',
      });
    }

    // 4. Safely link Google sub if not already set
    if (!adminUser.googleSub) {
      adminUser.googleSub = sub;
    }
    adminUser.isEmailVerified = true;
    await adminUser.save();

    // 5. Issue Admin JWT
    const jwtToken = generateToken(res, adminUser._id, adminUser.role);

    await AuditLog.create({
      admin: adminUser._id,
      adminEmail: adminUser.email,
      action: 'ADMIN_GOOGLE_LOGIN',
      module: 'AUTHENTICATION',
      details: `Admin ${adminUser.email} authenticated successfully via Google OAuth 2.0 (sub: ${sub}).`,
    });

    return res.status(200).json({
      success: true,
      message: 'Administrator Google authentication successful',
      token: jwtToken,
      user: {
        _id: adminUser._id,
        name: adminUser.name,
        email: adminUser.email,
        role: adminUser.role,
        status: adminUser.status,
      },
    });
  } catch (error) {
    console.error('googleAdminAuth Error:', error.message);
    const statusCode = error.status || 500;
    return res.status(statusCode).json({
      success: false,
      message: error.message || 'Administrator Google authentication failed.',
    });
  }
};

