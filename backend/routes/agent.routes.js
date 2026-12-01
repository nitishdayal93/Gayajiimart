import express from 'express';
import {
  listDeliveryAgents,
  createDeliveryAgent,
  updateDeliveryAgent,
  resetAgentPassword,
  toggleAgentStatus,
  updateAgentApprovalStatus,
  removeDeliveryAgent,
} from '../controllers/agent.controller.js';
import { protect, singleAdminOnly } from '../middleware/auth.middleware.js';
import { adminLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

// Strict Admin-Only Security: Requires valid authentication, ADMIN role, and matching ADMIN_EMAIL
router.use(protect, singleAdminOnly, adminLimiter);

// GET    /api/admin/agents                     — List all agents, stats, and slot summary
// POST   /api/admin/agents                     — Create agent (requires name, email, agentId, password)
router.get('/', listDeliveryAgents);
router.post('/', createDeliveryAgent);

// PUT    /api/admin/agents/:agentId            — Update agent profile (name, mobile)
// POST   /api/admin/agents/:agentId/reset-password — Admin resets agent password
router.put('/:agentId', updateDeliveryAgent);
router.post('/:agentId/reset-password', resetAgentPassword);

// PATCH  /api/admin/agents/:agentId/status      — Toggle/set status (active/inactive/blocked)
// PATCH  /api/admin/agents/:agentId/approval    — Update approval status (APPROVED/REJECTED/BLOCKED/DEACTIVATED)
router.patch('/:agentId/status', toggleAgentStatus);
router.patch('/:agentId/approval', updateAgentApprovalStatus);

// DELETE /api/admin/agents/:agentId            — Safe soft-deactivation (freeing up slot)
router.delete('/:agentId', removeDeliveryAgent);

export default router;
