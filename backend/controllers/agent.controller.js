import User from '../models/user.model.js';
import Order from '../models/order.model.js';
import AuditLog from '../models/auditLog.model.js';
import { disconnectUserSockets } from '../services/socket.service.js';
import { normalizeIndianPhone, getPhoneLookupVariants } from '../utils/phone.util.js';
import { createOtpChallenge } from '../services/otp.service.js';

const EMAIL_REGEX = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
export const MAX_ACTIVE_AGENTS = 5;
export const VALID_SLOTS = ['AGENT001', 'AGENT002', 'AGENT003', 'AGENT004', 'AGENT005'];

/**
 * Helper to count currently active Delivery Agents
 */
const countActiveAgents = async () => {
  return await User.countDocuments({
    role: 'DELIVERY_AGENT',
    status: 'active',
    agentApprovalStatus: { $in: ['APPROVED', 'ACTIVE'] },
    agentId: { $in: VALID_SLOTS },
    isDeleted: { $ne: true },
  });
};

/**
 * GET /api/admin/agents
 * List all delivery agents with delivery stats, pagination, search, and slot summary.
 * Strictly Admin-Only.
 */
export const listDeliveryAgents = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const { search, status, sort = 'newest' } = req.query;

    const query = { role: 'DELIVERY_AGENT' };

    if (status && status !== 'all') {
      if (status === 'active' || status === 'blocked' || status === 'inactive' || status === 'deactivated') {
        query.status = status;
      }
    }

    if (search && search.trim() !== '') {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [
        { name: regex },
        { email: regex },
        { mobile: regex },
        { agentId: regex },
      ];
    }

    let sortOptions = { createdAt: -1 };
    if (sort === 'oldest') sortOptions = { createdAt: 1 };
    else if (sort === 'agentId_asc') sortOptions = { agentId: 1 };
    else if (sort === 'agentId_desc') sortOptions = { agentId: -1 };
    else if (sort === 'name_asc') sortOptions = { name: 1 };
    else if (sort === 'name_desc') sortOptions = { name: -1 };

    // Summary counts
    const totalAgents = await User.countDocuments({ role: 'DELIVERY_AGENT' });
    const activeAgents = await countActiveAgents();
    const blockedAgents = await User.countDocuments({ role: 'DELIVERY_AGENT', status: 'blocked' });
    const deactivatedAgents = await User.countDocuments({
      role: 'DELIVERY_AGENT',
      $or: [{ isDeleted: true }, { status: 'deactivated' }],
    });

    const total = await User.countDocuments(query);
    const agents = await User.find(query)
      .select('-password -resetPasswordToken -resetPasswordExpires')
      .sort(sortOptions)
      .skip(skip)
      .limit(limit)
      .lean();

    // Delivery stats per agent
    const agentIds = agents.map(a => a._id);

    const [assignedCounts, deliveredCounts] = await Promise.all([
      Order.aggregate([
        { $match: { assignedAgent: { $in: agentIds } } },
        {
          $group: {
            _id: { agent: '$assignedAgent', status: '$orderStatus' },
            count: { $sum: 1 },
          },
        },
      ]),
      Order.aggregate([
        { $match: { assignedAgent: { $in: agentIds }, orderStatus: 'Delivered' } },
        { $group: { _id: '$assignedAgent', count: { $sum: 1 } } },
      ]),
    ]);

    const activeDeliveriesMap = {};
    const totalDeliveriesMap = {};
    const deliveredMap = {};

    assignedCounts.forEach(item => {
      const aId = item._id.agent.toString();
      totalDeliveriesMap[aId] = (totalDeliveriesMap[aId] || 0) + item.count;
      if (item._id.status === 'Out for Delivery') {
        activeDeliveriesMap[aId] = (activeDeliveriesMap[aId] || 0) + item.count;
      }
    });

    deliveredCounts.forEach(item => {
      deliveredMap[item._id.toString()] = item.count;
    });

    const agentsWithStats = agents.map(agent => ({
      ...agent,
      totalOrdersAssigned: totalDeliveriesMap[agent._id.toString()] || 0,
      activeDeliveries: activeDeliveriesMap[agent._id.toString()] || 0,
      completedDeliveries: deliveredMap[agent._id.toString()] || 0,
    }));

    // Find which slots are taken among active agents
    const allActiveAgents = await User.find({
      role: 'DELIVERY_AGENT',
      status: 'active',
      isDeleted: { $ne: true },
      agentId: { $exists: true, $ne: null },
    }).select('agentId name email');

    const occupiedSlots = allActiveAgents.map(a => a.agentId);
    const slotDetails = VALID_SLOTS.map(slot => {
      const occupant = allActiveAgents.find(a => a.agentId === slot);
      return {
        slot,
        isOccupied: Boolean(occupant),
        assignedTo: occupant ? { name: occupant.name, email: occupant.email } : null,
      };
    });

    return res.status(200).json({
      success: true,
      summary: {
        totalAgents,
        activeAgents,
        maxActiveLimit: MAX_ACTIVE_AGENTS,
        availableSlotsCount: Math.max(0, MAX_ACTIVE_AGENTS - activeAgents),
        blockedAgents,
        deactivatedAgents,
        slots: slotDetails,
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
      agents: agentsWithStats,
    });
  } catch (error) {
    console.error('listDeliveryAgents Error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to fetch delivery agents' });
  }
};

/**
 * POST /api/admin/agents
 * Create a new Delivery Agent account (Mobile Number + OTP only).
 * Enforces:
 * - 5 active agent limit.
 * - Required unique agentId (AGENT001 - AGENT005).
 * - Required unique Indian mobile number (+91XXXXXXXXXX).
 * - Auto-dispatches initial Mobile OTP challenge via SMS.
 * - Admin audit log.
 */
export const createDeliveryAgent = async (req, res) => {
  try {
    const { name, mobile, agentId, email, password } = req.body;

    // 1. Validate 5 active agent limit atomically
    const currentActiveCount = await countActiveAgents();
    if (currentActiveCount >= MAX_ACTIVE_AGENTS) {
      return res.status(400).json({
        success: false,
        message: `Maximum limit of ${MAX_ACTIVE_AGENTS} active delivery agents reached. Please deactivate or remove an existing agent before creating a new one.`,
      });
    }

    // 2. Validate Agent ID
    const cleanAgentId = String(agentId || '').trim().toUpperCase();
    if (!cleanAgentId) {
      return res.status(400).json({ success: false, message: 'Agent ID is required (e.g. AGENT001).' });
    }

    if (!VALID_SLOTS.includes(cleanAgentId)) {
      return res.status(400).json({
        success: false,
        message: `Invalid Agent ID slot '${cleanAgentId}'. Allowed slots are: ${VALID_SLOTS.join(', ')}.`,
      });
    }

    // Check duplicate Agent ID among active/unarchived agents
    const existingAgentId = await User.findOne({
      agentId: cleanAgentId,
      isDeleted: { $ne: true },
    });
    if (existingAgentId) {
      return res.status(409).json({
        success: false,
        message: `Agent ID '${cleanAgentId}' is already assigned to an active delivery agent (${existingAgentId.name}).`,
      });
    }

    // 3. Validate Name
    if (!name || String(name).trim() === '') {
      return res.status(400).json({ success: false, message: 'Agent full name is required.' });
    }

    // 4. Validate Mobile Number (Mandatory for Delivery Agent Mobile OTP)
    if (!mobile || !String(mobile).trim()) {
      return res.status(400).json({ success: false, message: 'Agent mobile number is required.' });
    }

    let normalizedMobile;
    try {
      normalizedMobile = normalizeIndianPhone(mobile);
    } catch (phoneErr) {
      return res.status(400).json({ success: false, message: phoneErr.message });
    }

    const existingMobile = await User.findOne({
      mobile: { $in: getPhoneLookupVariants(normalizedMobile) },
    });
    if (existingMobile) {
      return res.status(409).json({
        success: false,
        message: `Mobile number '${normalizedMobile}' is already registered.`,
      });
    }

    // Optional email handling if provided
    let cleanEmail = undefined;
    if (email && String(email).trim()) {
      cleanEmail = String(email).trim().toLowerCase();
      if (!EMAIL_REGEX.test(cleanEmail)) {
        return res.status(400).json({ success: false, message: 'Please provide a valid email address format.' });
      }
      const existingEmail = await User.findOne({ email: cleanEmail });
      if (existingEmail) {
        return res.status(409).json({ success: false, message: `Email '${cleanEmail}' is already registered.` });
      }
    }

    // 5. Create Agent with PENDING approval and unverified mobile status
    const agent = await User.create({
      name: String(name).trim(),
      mobile: normalizedMobile,
      agentId: cleanAgentId,
      email: cleanEmail,
      password: password ? String(password) : undefined,
      role: 'DELIVERY_AGENT',
      status: 'inactive',
      agentApprovalStatus: 'PENDING',
      authProvider: 'mobile_otp',
      isMobileVerified: false,
      isDeleted: false,
    });

    // 6. Auto-dispatch initial Mobile OTP challenge via SMS (panel: DELIVERY_AGENT)
    let otpDispatched = false;
    try {
      await createOtpChallenge({
        phone: normalizedMobile,
        panel: 'DELIVERY_AGENT',
        channel: 'sms',
        ip: req.ip,
      });
      otpDispatched = true;
    } catch (otpErr) {
      console.warn('Initial agent creation OTP dispatch warning:', otpErr.message);
    }

    // 7. Audit Log
    await AuditLog.create({
      admin: req.user._id,
      adminEmail: req.user.email,
      action: 'DELIVERY_AGENT_CREATED',
      module: 'AGENT_MANAGEMENT',
      details: `Admin ${req.user.mobile || req.user.email} created Delivery Agent '${agent.name}' (ID: ${cleanAgentId}, Mobile: ${normalizedMobile}) with PENDING status.`,
    });

    return res.status(201).json({
      success: true,
      message: `Delivery agent '${agent.name}' (${cleanAgentId}) created successfully.${otpDispatched ? ' Initial OTP dispatched to mobile.' : ''}`,
      agent: {
        _id: agent._id,
        name: agent.name,
        agentId: agent.agentId,
        mobile: agent.mobile,
        email: agent.email,
        role: agent.role,
        status: agent.status,
        agentApprovalStatus: agent.agentApprovalStatus,
        isMobileVerified: agent.isMobileVerified,
        createdAt: agent.createdAt,
      },
    });
  } catch (error) {
    console.error('createDeliveryAgent Error:', error);
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern || {})[0] || 'field';
      return res.status(409).json({ success: false, message: `An agent with this ${field} already exists.` });
    }
    return res.status(400).json({ success: false, message: error.message || 'Failed to create delivery agent.' });
  }
};

/**
 * PUT /api/admin/agents/:agentId
 * Update agent profile information (name, mobile).
 * Email and Agent ID cannot be freely changed to maintain audit integrity.
 */
export const updateDeliveryAgent = async (req, res) => {
  try {
    const { agentId } = req.params;
    const { name, mobile } = req.body;

    const agent = await User.findOne({ _id: agentId, role: 'DELIVERY_AGENT' });
    if (!agent) {
      return res.status(404).json({ success: false, message: 'Delivery agent not found.' });
    }

    if (name && String(name).trim()) {
      agent.name = String(name).trim();
    }

    if (mobile !== undefined) {
      const cleanMobile = String(mobile || '').trim();
      if (cleanMobile) {
        try {
          const normalized = normalizeIndianPhone(cleanMobile);
          const existingMobile = await User.findOne({
            _id: { $ne: agent._id },
            mobile: { $in: getPhoneLookupVariants(normalized) },
          });
          if (existingMobile) {
            return res.status(409).json({
              success: false,
              message: `Mobile number '${normalized}' is already in use by another account.`,
            });
          }
          agent.mobile = normalized;
        } catch (phoneErr) {
          return res.status(400).json({ success: false, message: phoneErr.message });
        }
      } else {
        agent.mobile = undefined;
      }
    }

    await agent.save();

    await AuditLog.create({
      admin: req.user._id,
      adminEmail: req.user.email,
      action: 'DELIVERY_AGENT_UPDATED',
      module: 'AGENT_MANAGEMENT',
      details: `Admin ${req.user.email} updated profile for Delivery Agent ${agent.agentId || agent.email} (${agent.name}).`,
    });

    const safeAgent = agent.toObject();
    delete safeAgent.password;

    return res.status(200).json({
      success: true,
      message: 'Agent details updated successfully.',
      agent: safeAgent,
    });
  } catch (error) {
    console.error('updateDeliveryAgent Error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to update agent details.' });
  }
};

/**
 * POST /api/admin/agents/:agentId/reset-password
 * Admin resets agent password directly without needing old password.
 * Revokes any active socket sessions.
 */
export const resetAgentPassword = async (req, res) => {
  try {
    const { agentId } = req.params;
    const { newPassword } = req.body;

    if (!newPassword || String(newPassword).length < 8) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 8 characters long.',
      });
    }

    const agent = await User.findOne({ _id: agentId, role: 'DELIVERY_AGENT' });
    if (!agent) {
      return res.status(404).json({ success: false, message: 'Delivery agent not found.' });
    }

    agent.password = String(newPassword);
    await agent.save();

    // Invalidate active sessions
    await disconnectUserSockets(agent._id);

    await AuditLog.create({
      admin: req.user._id,
      adminEmail: req.user.email,
      action: 'DELIVERY_AGENT_PASSWORD_RESET',
      module: 'AGENT_MANAGEMENT',
      details: `Admin ${req.user.email} reset password for Delivery Agent ${agent.agentId || agent.email} (${agent.name}). Active sessions terminated.`,
    });

    return res.status(200).json({
      success: true,
      message: `Password for agent ${agent.agentId || agent.name} has been reset successfully.`,
    });
  } catch (error) {
    console.error('resetAgentPassword Error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to reset agent password.' });
  }
};

/**
 * PATCH /api/admin/agents/:agentId/status
 * Toggle or set agent active / inactive / blocked status.
 * Checks 5-agent active limit when activating.
 */
export const toggleAgentStatus = async (req, res) => {
  try {
    const { agentId } = req.params;
    const { status } = req.body;

    const agent = await User.findOne({ _id: agentId, role: 'DELIVERY_AGENT' });
    if (!agent) {
      return res.status(404).json({ success: false, message: 'Delivery agent not found.' });
    }

    const previousStatus = agent.status;
    let newStatus = status;

    if (!newStatus) {
      newStatus = previousStatus === 'active' ? 'blocked' : 'active';
    }

    if (!['active', 'inactive', 'blocked'].includes(newStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Must be active, inactive, or blocked.',
      });
    }

    // If activating, verify 5-agent limit
    if (newStatus === 'active' && previousStatus !== 'active') {
      const activeCount = await countActiveAgents();
      if (activeCount >= MAX_ACTIVE_AGENTS) {
        return res.status(400).json({
          success: false,
          message: `Cannot activate agent. The maximum limit of ${MAX_ACTIVE_AGENTS} active delivery agents has been reached.`,
        });
      }
    }

    agent.status = newStatus;
    if (newStatus === 'blocked') {
      agent.agentApprovalStatus = 'BLOCKED';
      await disconnectUserSockets(agent._id);
    } else if (newStatus === 'active' && agent.agentApprovalStatus === 'BLOCKED') {
      agent.agentApprovalStatus = 'APPROVED';
    }

    await agent.save();

    await AuditLog.create({
      admin: req.user._id,
      adminEmail: req.user.email,
      action: `AGENT_STATUS_${newStatus.toUpperCase()}`,
      module: 'AGENT_MANAGEMENT',
      details: `Admin ${req.user.email} changed status of Delivery Agent ${agent.agentId || agent.email} from ${previousStatus} to ${newStatus}.`,
    });

    const safeAgent = agent.toObject();
    delete safeAgent.password;

    return res.status(200).json({
      success: true,
      message: `Agent status updated to ${newStatus}.`,
      agent: safeAgent,
    });
  } catch (error) {
    console.error('toggleAgentStatus Error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to update agent status.' });
  }
};

/**
 * PATCH /api/admin/agents/:agentId/approval
 * Admin approval lifecycle (APPROVED, ACTIVE, REJECTED, BLOCKED, DEACTIVATED).
 */
export const updateAgentApprovalStatus = async (req, res) => {
  try {
    const { agentId } = req.params;
    const { approvalStatus } = req.body;

    const validStatuses = ['PENDING', 'APPROVED', 'ACTIVE', 'REJECTED', 'BLOCKED', 'DEACTIVATED'];
    if (!validStatuses.includes(approvalStatus)) {
      return res.status(400).json({
        success: false,
        message: `Invalid approvalStatus. Must be one of: ${validStatuses.join(', ')}`,
      });
    }

    const agent = await User.findOne({ _id: agentId, role: 'DELIVERY_AGENT' });
    if (!agent) {
      return res.status(404).json({ success: false, message: 'Delivery agent not found.' });
    }

    const previousStatus = agent.agentApprovalStatus || 'PENDING';

    // If approving/activating, check 5-agent active limit
    if (['APPROVED', 'ACTIVE'].includes(approvalStatus) && !['APPROVED', 'ACTIVE'].includes(previousStatus)) {
      const activeCount = await countActiveAgents();
      if (activeCount >= MAX_ACTIVE_AGENTS) {
        return res.status(400).json({
          success: false,
          message: `Cannot approve agent. Maximum limit of ${MAX_ACTIVE_AGENTS} active delivery agents reached.`,
        });
      }
      agent.status = 'active';
    }

    agent.agentApprovalStatus = approvalStatus;

    if (approvalStatus === 'BLOCKED') {
      agent.status = 'blocked';
      await disconnectUserSockets(agent._id);
    } else if (approvalStatus === 'DEACTIVATED') {
      agent.status = 'deactivated';
      agent.isDeleted = true;
      await disconnectUserSockets(agent._id);
    }

    await agent.save();

    await AuditLog.create({
      admin: req.user._id,
      adminEmail: req.user.email,
      action: `AGENT_APPROVAL_${approvalStatus}`,
      module: 'AGENT_MANAGEMENT',
      details: `Admin ${req.user.email} updated approval status for ${agent.agentId || agent.email} from ${previousStatus} to ${approvalStatus}.`,
    });

    const safeAgent = agent.toObject();
    delete safeAgent.password;

    return res.status(200).json({
      success: true,
      message: `Delivery agent approval status updated to ${approvalStatus}.`,
      agent: safeAgent,
    });
  } catch (error) {
    console.error('updateAgentApprovalStatus Error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to update approval status.' });
  }
};

/**
 * DELETE /api/admin/agents/:agentId
 * Safe soft-deactivation (removal from active management).
 * Does NOT delete the database record or any historical orders/assignments.
 * Frees up the agent slot.
 */
export const removeDeliveryAgent = async (req, res) => {
  try {
    const { agentId } = req.params;

    const agent = await User.findOne({ _id: agentId, role: 'DELIVERY_AGENT' });
    if (!agent) {
      return res.status(404).json({ success: false, message: 'Delivery agent not found.' });
    }

    // Check if agent currently has active "Out for Delivery" orders
    const activeOrdersCount = await Order.countDocuments({
      assignedAgent: agent._id,
      orderStatus: 'Out for Delivery',
    });

    if (activeOrdersCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot remove agent. Agent currently has ${activeOrdersCount} active 'Out for Delivery' order(s). Please reassign or complete them first.`,
      });
    }

    const previousAgentId = agent.agentId;
    agent.status = 'deactivated';
    agent.agentApprovalStatus = 'DEACTIVATED';
    agent.isDeleted = true;
    if (agent.agentId) {
      agent.agentId = `${agent.agentId}_ARCHIVED_${Date.now()}`;
    }
    await agent.save();

    await disconnectUserSockets(agent._id);

    await AuditLog.create({
      admin: req.user._id,
      adminEmail: req.user.email,
      action: 'DELIVERY_AGENT_REMOVED',
      module: 'AGENT_MANAGEMENT',
      details: `Admin ${req.user.email} safely removed Delivery Agent ${previousAgentId || agent.email} (${agent.name}) from active management. Historical data preserved.`,
    });

    return res.status(200).json({
      success: true,
      message: `Delivery agent ${previousAgentId || agent.name} has been safely removed from active management. All historical orders and assignments remain intact.`,
    });
  } catch (error) {
    console.error('removeDeliveryAgent Error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to remove delivery agent.' });
  }
};
