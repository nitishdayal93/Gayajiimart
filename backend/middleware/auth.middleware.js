import jwt from 'jsonwebtoken';
import User from '../models/user.model.js';

export const protect = async (req, res, next) => {
  let token;

  // Check HTTP-only cookie first
  if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  } 
  // Fallback to Bearer token header
  else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized, no authentication token provided',
    });
  }

  try {
    if (!process.env.JWT_SECRET) {
      throw new Error('Server configuration error: Missing JWT_SECRET');
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    req.user = await User.findById(decoded.userId).select('-password');
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'User no longer exists',
      });
    }

    // Blocked user session protection: reject immediately even with valid JWT
    if (req.user.status === 'blocked') {
      return res.status(403).json({
        success: false,
        message: 'Access denied: Your account has been deactivated or blocked',
      });
    }

    // Delivery agent lifecycle protection: reject blocked or rejected agents
    if (req.user.role === 'DELIVERY_AGENT' && (req.user.agentApprovalStatus === 'BLOCKED' || req.user.agentApprovalStatus === 'REJECTED')) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: Your delivery agent account has been blocked or rejected',
      });
    }
    
    next();
  } catch (error) {
    console.error('JWT Token Verification Error:', error.message);
    return res.status(401).json({
      success: false,
      message: 'Not authorized, invalid or expired token',
    });
  }
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Not authenticated' });
    }
    const userRole = req.user.role;
    // SUPER_ADMIN has access to everything
    if (userRole === 'SUPER_ADMIN') return next();

    // Map admin variants
    const allowedRoles = roles.map(r => r.toUpperCase());
    const currentRole = userRole.toUpperCase();

    if (allowedRoles.includes(currentRole) || (allowedRoles.includes('ADMIN') && currentRole === 'ADMIN')) {
      return next();
    }

    return res.status(403).json({
      success: false,
      message: `Access forbidden: Role '${req.user?.role}' is not authorized for this action`,
    });
  };
};

/**
 * Strict Single-Admin Authorization Middleware
 * Enforces that:
 * 1. User is authenticated.
 * 2. User has an ADMIN role.
 * 3. User mobile strictly matches authoritative process.env.ADMIN_PHONE.
 * (ADMIN_EMAIL is not accepted as an alternative authorization identity).
 */
export const singleAdminOnly = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Not authenticated' });
  }

  const userRole = (req.user.role || '').toUpperCase();
  if (userRole !== 'ADMIN' && userRole !== 'SUPER_ADMIN') {
    return res.status(403).json({
      success: false,
      message: 'Access denied: Administrator privileges required.'
    });
  }

  const configuredAdminPhone = process.env.ADMIN_PHONE ? process.env.ADMIN_PHONE.trim() : null;
  const userMobile = (req.user.mobile || '').trim();

  if (!configuredAdminPhone) {
    return res.status(500).json({
      success: false,
      message: 'Server configuration error: ADMIN_PHONE is not configured.'
    });
  }

  const isPhoneMatch = Boolean(
    userMobile === configuredAdminPhone || userMobile === configuredAdminPhone.replace('+91', '')
  );

  if (!isPhoneMatch) {
    return res.status(403).json({
      success: false,
      message: 'Access denied: You are not authorized to perform administrator actions.'
    });
  }

  next();
};
