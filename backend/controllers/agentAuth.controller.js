import User from '../models/user.model.js';
import generateToken from '../utils/generateToken.js';
import AuditLog from '../models/auditLog.model.js';

/**
 * POST /api/auth/agent/login
 * Authenticate Delivery Agent via Email or Agent ID + Password
 * Strict Role, Status, and Approval Validation
 */
export const agentLogin = async (req, res) => {
  try {
    const { identifier, password } = req.body;

    if (!identifier || !String(identifier).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Email or Agent ID is required.',
      });
    }

    if (!password || !String(password).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Password is required.',
      });
    }

    const cleanId = String(identifier).trim();
    const isEmail = cleanId.includes('@');

    // Build query for DELIVERY_AGENT role only
    const query = isEmail
      ? { email: cleanId.toLowerCase(), role: 'DELIVERY_AGENT' }
      : { agentId: cleanId.toUpperCase(), role: 'DELIVERY_AGENT' };

    // Explicitly select password which has select: false
    const agent = await User.findOne(query).select('+password');

    if (!agent) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials. Please verify your Email/Agent ID and password.',
      });
    }

    // Check soft-deleted / deactivated state
    if (agent.isDeleted || agent.status === 'deactivated' || agent.agentApprovalStatus === 'DEACTIVATED') {
      return res.status(403).json({
        success: false,
        message: 'Access denied: This delivery agent account has been deactivated by the store administrator.',
      });
    }

    // Check blocked status
    if (agent.status === 'blocked' || agent.agentApprovalStatus === 'BLOCKED') {
      return res.status(403).json({
        success: false,
        message: 'Access denied: Your delivery agent account has been blocked. Please contact store management.',
      });
    }

    // Check rejection status
    if (agent.agentApprovalStatus === 'REJECTED') {
      return res.status(403).json({
        success: false,
        message: 'Access denied: Your delivery agent account registration was rejected by store management.',
      });
    }

    // Check pending approval
    if (agent.agentApprovalStatus === 'PENDING' || !agent.agentApprovalStatus) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: Your agent account is pending administrator approval.',
      });
    }

    // Check active status
    if (agent.status !== 'active' || (agent.agentApprovalStatus !== 'APPROVED' && agent.agentApprovalStatus !== 'ACTIVE')) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: Your delivery agent account is currently inactive.',
      });
    }

    // Compare password
    const isMatch = await agent.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials. Please verify your Email/Agent ID and password.',
      });
    }

    // Generate JWT and set secure cookie
    const token = generateToken(res, agent._id, agent.role);

    return res.status(200).json({
      success: true,
      message: 'Delivery agent login successful',
      token,
      user: {
        _id: agent._id,
        name: agent.name,
        email: agent.email,
        agentId: agent.agentId,
        role: agent.role,
        status: agent.status,
        agentApprovalStatus: agent.agentApprovalStatus,
      },
    });
  } catch (error) {
    console.error('agentLogin Error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error during delivery agent authentication',
    });
  }
};

/**
 * PUT /api/auth/agent/change-password
 * Authenticated Agent self-service password update (requires existing password)
 */
export const agentChangePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password and new password are required.',
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 8 characters long.',
      });
    }

    const agent = await User.findById(req.user._id).select('+password');
    if (!agent || agent.role !== 'DELIVERY_AGENT') {
      return res.status(403).json({
        success: false,
        message: 'Access denied: Only delivery agents can access this endpoint.',
      });
    }

    const isMatch = await agent.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect.',
      });
    }

    agent.password = newPassword;
    await agent.save();

    await AuditLog.create({
      admin: agent._id,
      adminEmail: agent.email,
      action: 'AGENT_PASSWORD_SELF_CHANGED',
      module: 'AGENT_MANAGEMENT',
      details: `Delivery agent ${agent.agentId || agent.email} updated their password.`,
    });

    return res.status(200).json({
      success: true,
      message: 'Password changed successfully.',
    });
  } catch (error) {
    console.error('agentChangePassword Error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to change password.',
    });
  }
};

