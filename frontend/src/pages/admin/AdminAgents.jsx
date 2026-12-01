import { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import AdminStatCard from '../../components/admin/AdminStatCard';
import AdminLoadingState from '../../components/admin/AdminLoadingState';
import AdminErrorState from '../../components/admin/AdminErrorState';
import AdminEmptyState from '../../components/admin/AdminEmptyState';
import {
  FiUserCheck,
  FiUsers,
  FiUserX,
  FiPlus,
  FiSearch,
  FiX,
  FiRefreshCw,
  FiChevronLeft,
  FiChevronRight,
  FiAlertTriangle,
  FiEye,
  FiToggleLeft,
  FiToggleRight,
  FiPhone,
  FiCalendar,
  FiPackage,
  FiEdit,
  FiTrash2,
  FiCheckCircle,
  FiXCircle,
  FiShield,
  FiClock
} from 'react-icons/fi';

const VALID_SLOTS = ['AGENT001', 'AGENT002', 'AGENT003', 'AGENT004', 'AGENT005'];

// ─── Create Agent Modal (Mobile + OTP Only, No Email / No Password) ────────────

function CreateAgentModal({ onClose, onCreated, availableSlots = [], activeCount = 0 }) {
  const [form, setForm] = useState({
    name: '',
    mobile: '',
    agentId: availableSlots[0] || 'AGENT001',
  });
  const [submitting, setSubmitting] = useState(false);
  const [fieldError, setFieldError] = useState('');
  const [success, setSuccess] = useState('');

  const isFull = activeCount >= 5;

  const handleChange = (e) => {
    setFieldError('');
    setSuccess('');
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleMobileChange = (e) => {
    const val = e.target.value.replace(/\D/g, '').slice(0, 10);
    setFieldError('');
    setSuccess('');
    setForm(prev => ({ ...prev, mobile: val }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFieldError('');
    setSuccess('');

    if (isFull) {
      return setFieldError('Maximum limit of 5 active delivery agents reached. Deactivate or remove an existing agent first.');
    }

    if (!form.name.trim()) return setFieldError('Full name is required.');
    if (!form.mobile.trim() || form.mobile.trim().length !== 10) {
      return setFieldError('Please enter a valid 10-digit Indian mobile number.');
    }
    if (!form.agentId.trim()) return setFieldError('Agent ID is required.');

    try {
      setSubmitting(true);
      const res = await api.post('/admin/agents', {
        name: form.name.trim(),
        mobile: `+91${form.mobile.trim()}`,
        agentId: form.agentId.trim().toUpperCase(),
      });

      if (res.data.success) {
        setSuccess(`Agent '${res.data.agent.name}' (${res.data.agent.agentId}) created. Initial OTP challenge dispatched.`);
        setTimeout(() => {
          onCreated();
          onClose();
        }, 1200);
      }
    } catch (err) {
      setFieldError(err.response?.data?.message || 'Failed to create agent. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-100 text-emerald-700 rounded-2xl flex items-center justify-center">
              <FiUserCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Add Delivery Agent</h2>
              <p className="text-[11px] text-slate-500">Admin-controlled Mobile OTP provisioning (Max 5 slots).</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition"
          >
            <FiX className="w-4 h-4" />
          </button>
        </div>

        {isFull ? (
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-amber-800 text-xs space-y-2">
            <p className="font-bold flex items-center gap-1.5">
              <FiAlertTriangle className="w-4 h-4 text-amber-600" />
              All 5 Delivery Agent Slots are Active
            </p>
            <p>
              Gaya Jii Mart allows exactly 5 active delivery agents. To add a new agent, deactivate or remove an existing agent.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Slot / Agent ID selector */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Agent Slot (ID) *</label>
              <select
                name="agentId"
                value={form.agentId}
                onChange={handleChange}
                required
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-gray-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-slate-900 focus:bg-white transition"
              >
                {VALID_SLOTS.map(slot => (
                  <option key={slot} value={slot}>
                    {slot} {availableSlots.includes(slot) ? '(Available)' : '(Occupied/In Use)'}
                  </option>
                ))}
              </select>
            </div>

            {/* Name */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Full Name *</label>
              <input
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="e.g. Ramesh Kumar"
                required
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-gray-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-slate-900 focus:bg-white transition"
              />
            </div>

            {/* Mobile Number */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Mobile Number *</label>
              <div className="relative flex items-center">
                <span className="absolute left-3.5 text-xs font-bold text-slate-500 select-none">
                  +91
                </span>
                <input
                  type="tel"
                  name="mobile"
                  value={form.mobile}
                  onChange={handleMobileChange}
                  placeholder="9876543210"
                  required
                  maxLength={10}
                  className="w-full pl-12 pr-3.5 py-2.5 bg-slate-50 border border-gray-200 rounded-xl text-xs font-semibold text-slate-900 tracking-wider focus:outline-none focus:border-slate-900 focus:bg-white transition"
                />
              </div>
              <p className="mt-1 text-[10px] text-slate-500">
                Agent will verify this mobile number via a 6-digit SMS OTP.
              </p>
            </div>

            {fieldError && (
              <p className="text-xs text-rose-600 font-semibold bg-rose-50 border border-rose-200 rounded-xl p-2.5">
                {fieldError}
              </p>
            )}

            {success && (
              <p className="text-xs text-emerald-700 font-semibold bg-emerald-50 border border-emerald-200 rounded-xl p-2.5 flex items-center gap-1.5">
                <FiCheckCircle className="w-4 h-4" /> {success}
              </p>
            )}

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition disabled:opacity-50"
              >
                {submitting ? 'Creating...' : 'Create Agent'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

// ─── View Agent Details Modal ──────────────────────────────────────────────────

function ViewAgentModal({ agent, onClose, onApprovalChanged, onStatusChanged }) {
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState('');

  const handleApproval = async (status) => {
    try {
      setSubmitting(true);
      setActionError('');
      const res = await api.patch(`/admin/agents/${agent._id}/approval`, { approvalStatus: status });
      if (res.data.success) {
        onApprovalChanged();
        onClose();
      }
    } catch (err) {
      setActionError(err.response?.data?.message || `Failed to set status to ${status}.`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async () => {
    try {
      setSubmitting(true);
      setActionError('');
      const newStatus = agent.status === 'active' ? 'blocked' : 'active';
      const res = await api.patch(`/admin/agents/${agent._id}/status`, { status: newStatus });
      if (res.data.success) {
        onStatusChanged();
        onClose();
      }
    } catch (err) {
      setActionError(err.response?.data?.message || 'Failed to toggle status.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-slate-100 text-slate-800 rounded-2xl flex items-center justify-center">
              <FiEye className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-black px-2 py-0.5 rounded-lg bg-slate-900 text-white">
                  {agent.agentId || 'AGENT'}
                </span>
                <h2 className="text-base font-extrabold text-slate-900">{agent.name}</h2>
              </div>
              <p className="text-[11px] text-slate-500">Delivery Agent Profile & Security State</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl text-slate-400 hover:text-slate-900">
            <FiX className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          {/* Mobile and OTP verification */}
          <div className="p-3 bg-slate-50 rounded-2xl border border-gray-200 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <FiPhone className="w-4 h-4 text-slate-600" />
              <div>
                <p className="text-[10px] uppercase font-bold text-slate-400">Registered Mobile</p>
                <p className="font-mono font-bold text-slate-900">{agent.mobile || 'None'}</p>
              </div>
            </div>
            <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold border ${
              agent.isMobileVerified
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-amber-50 text-amber-700 border-amber-200'
            }`}>
              {agent.isMobileVerified ? 'OTP Verified' : 'OTP Pending'}
            </span>
          </div>

          {/* Lifecycle & Approval Status */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="p-3 bg-slate-50 rounded-2xl border border-gray-200">
              <p className="text-[10px] uppercase font-bold text-slate-400">Admin Approval</p>
              <div className="mt-1 flex items-center gap-1.5">
                <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                  agent.agentApprovalStatus === 'APPROVED' || agent.agentApprovalStatus === 'ACTIVE'
                    ? 'bg-emerald-100 text-emerald-800'
                    : agent.agentApprovalStatus === 'REJECTED'
                    ? 'bg-rose-100 text-rose-800'
                    : 'bg-amber-100 text-amber-800'
                }`}>
                  {agent.agentApprovalStatus || 'PENDING'}
                </span>
              </div>
            </div>
            <div className="p-3 bg-slate-50 rounded-2xl border border-gray-200">
              <p className="text-[10px] uppercase font-bold text-slate-400">Account Status</p>
              <div className="mt-1 flex items-center gap-1.5">
                <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                  agent.status === 'active'
                    ? 'bg-emerald-100 text-emerald-800'
                    : agent.status === 'blocked'
                    ? 'bg-rose-100 text-rose-800'
                    : 'bg-slate-200 text-slate-700'
                }`}>
                  {agent.status}
                </span>
              </div>
            </div>
          </div>

          {/* Delivery statistics */}
          <div className="p-3 bg-slate-50 rounded-2xl border border-gray-200 grid grid-cols-3 gap-2 text-center">
            <div>
              <p className="text-[10px] font-bold text-slate-400">ACTIVE</p>
              <p className="text-base font-extrabold text-blue-700">{agent.activeDeliveries || 0}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400">COMPLETED</p>
              <p className="text-base font-extrabold text-emerald-700">{agent.completedDeliveries || 0}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400">TOTAL</p>
              <p className="text-base font-extrabold text-slate-800">{agent.totalOrdersAssigned || 0}</p>
            </div>
          </div>

          <div className="text-[11px] text-slate-400 flex items-center gap-2 pt-1">
            <FiCalendar className="w-3.5 h-3.5" />
            <span>Created: {agent.createdAt ? new Date(agent.createdAt).toLocaleDateString() : 'N/A'}</span>
          </div>
        </div>

        {actionError && (
          <p className="text-xs text-rose-600 font-semibold bg-rose-50 border border-rose-200 rounded-xl p-2.5">
            {actionError}
          </p>
        )}

        {/* Quick Admin Actions */}
        <div className="pt-2 border-t border-gray-100 space-y-2">
          {agent.agentApprovalStatus === 'PENDING' && (
            <div className="flex gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleApproval('APPROVED')}
                className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition flex items-center justify-center gap-1.5"
              >
                <FiCheckCircle className="w-3.5 h-3.5" /> Approve Agent
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleApproval('REJECTED')}
                className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl transition flex items-center justify-center gap-1.5"
              >
                <FiXCircle className="w-3.5 h-3.5" /> Reject Agent
              </button>
            </div>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={handleToggleStatus}
              className={`flex-1 py-2 font-bold text-xs rounded-xl border transition ${
                agent.status === 'active'
                  ? 'border-rose-200 text-rose-700 hover:bg-rose-50'
                  : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
              }`}
            >
              {agent.status === 'active' ? 'Block Agent' : 'Activate Agent'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Edit Agent Modal (Name & Mobile) ──────────────────────────────────────────

function EditAgentModal({ agent, onClose, onUpdated }) {
  const [name, setName] = useState(agent.name || '');
  const [mobile, setMobile] = useState(
    (agent.mobile || '').replace('+91', '')
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleUpdate = async (e) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) return setError('Name is required.');
    if (!mobile.trim() || mobile.trim().length !== 10) {
      return setError('Please enter a valid 10-digit mobile number.');
    }

    try {
      setSubmitting(true);
      const res = await api.put(`/admin/agents/${agent._id}`, {
        name: name.trim(),
        mobile: `+91${mobile.trim()}`,
      });
      if (res.data.success) {
        onUpdated();
        onClose();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update agent details.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 text-blue-700 rounded-2xl flex items-center justify-center">
              <FiEdit className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Edit Agent Details</h2>
              <p className="text-[11px] text-slate-500 font-mono">{agent.agentId || 'AGENT'}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl text-slate-400 hover:text-slate-900">
            <FiX className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleUpdate} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Full Name *</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-gray-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Mobile Number *</label>
            <div className="relative flex items-center">
              <span className="absolute left-3.5 text-xs font-bold text-slate-500 select-none">
                +91
              </span>
              <input
                type="tel"
                value={mobile}
                onChange={e => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="9876543210"
                maxLength={10}
                required
                className="w-full pl-12 pr-3.5 py-2.5 bg-slate-50 border border-gray-200 rounded-xl text-xs font-semibold text-slate-900 tracking-wider focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-gray-200 text-[11px] text-slate-500 space-y-1">
            <p><span className="font-semibold text-slate-700">Agent ID:</span> {agent.agentId || 'Unassigned'}</p>
            <p className="text-[10px] text-slate-400 italic">Agent ID is immutable to preserve fleet slot and order tracking integrity.</p>
          </div>

          {error && <p className="text-xs text-rose-600 font-semibold bg-rose-50 border border-rose-200 rounded-xl p-2.5">{error}</p>}

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl disabled:opacity-50"
            >
              {submitting ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Remove / Soft-Deactivate Modal ────────────────────────────────────────────

function RemoveAgentModal({ agent, onClose, onRemoved }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleRemove = async () => {
    try {
      setSubmitting(true);
      setError('');
      const res = await api.delete(`/admin/agents/${agent._id}`);
      if (res.data.success) {
        onRemoved();
        onClose();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to remove agent.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4">
        <div className="w-12 h-12 bg-rose-100 text-rose-700 rounded-2xl flex items-center justify-center mx-auto">
          <FiTrash2 className="w-6 h-6" />
        </div>

        <div className="text-center space-y-1">
          <h2 className="text-base font-extrabold text-slate-900">Remove Agent from Active Fleet?</h2>
          <p className="text-xs font-semibold text-slate-700">{agent.name} ({agent.agentId || agent.mobile})</p>
        </div>

        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs space-y-1.5">
          <p className="font-bold flex items-center gap-1">
            <FiShield className="w-3.5 h-3.5 text-amber-600" /> Safe Deactivation Guarantee
          </p>
          <p className="text-[11px] text-amber-700">
            Historical orders, delivery assignments, and audit logs are 100% preserved. This agent slot will be freed up for another account.
          </p>
        </div>

        {error && <p className="text-xs text-rose-600 font-semibold bg-rose-50 border border-rose-200 rounded-xl p-2.5">{error}</p>}

        <div className="flex gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleRemove}
            disabled={submitting}
            className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl disabled:opacity-50"
          >
            {submitting ? 'Removing...' : 'Confirm Remove'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Admin Agents Page ────────────────────────────────────────────────────

export default function AdminAgents() {
  const [agents, setAgents] = useState([]);
  const [summary, setSummary] = useState({
    totalAgents: 0,
    activeAgents: 0,
    blockedAgents: 0,
    deactivatedAgents: 0,
    slots: [],
  });
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);

  // Modals state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [viewTarget, setViewTarget] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [removeTarget, setRemoveTarget] = useState(null);

  // Search debounce
  useEffect(() => {
    const t = setTimeout(() => { setDebouncedSearch(search); setPage(1); }, 400);
    return () => clearTimeout(t);
  }, [search]);

  const fetchAgents = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = { page, limit: 20, sort: sortBy };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (statusFilter !== 'all') params.status = statusFilter;

      const res = await api.get('/admin/agents', { params });
      if (res.data.success) {
        setAgents(res.data.agents || []);
        if (res.data.summary) setSummary(res.data.summary);
        if (res.data.pagination) setPagination(res.data.pagination);
      } else {
        setError(res.data.message || 'Failed to load agents');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load delivery agents. Check backend connection.');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, statusFilter, sortBy]);

  useEffect(() => { fetchAgents(); }, [fetchAgents]);

  const toggleStatus = async (agent) => {
    try {
      const newStatus = agent.status === 'active' ? 'blocked' : 'active';
      const res = await api.patch(`/admin/agents/${agent._id}/status`, { status: newStatus });
      if (res.data.success) {
        fetchAgents();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update agent status.');
    }
  };

  const handleApprovalAction = async (agent, status) => {
    try {
      const res = await api.patch(`/admin/agents/${agent._id}/approval`, { approvalStatus: status });
      if (res.data.success) {
        fetchAgents();
      }
    } catch (err) {
      alert(err.response?.data?.message || `Failed to update approval status to ${status}.`);
    }
  };

  const availableSlots = (summary.slots || [])
    .filter(s => !s.isOccupied)
    .map(s => s.slot);

  const isFiltered = debouncedSearch || statusFilter !== 'all' || sortBy !== 'newest';

  return (
    <div className="space-y-6">
      {/* 1. Header */}
      <AdminPageHeader
        title="Delivery Agent Management"
        subtitle="Admin-controlled Mobile OTP provisioning, status management, and 5-slot fleet enforcement."
      >
        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-xs transition"
        >
          <FiPlus className="w-4 h-4" />
          <span>Add Delivery Agent</span>
        </button>
      </AdminPageHeader>

      {/* 2. Five-Agent Slots Visual Fleet Banner */}
      <div className="bg-white rounded-3xl border border-gray-200 p-5 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-slate-900 text-sm">Active Fleet Slots</span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
              {summary.activeAgents || 0} / 5 Active
            </span>
          </div>
          <span className="text-[11px] text-slate-500 font-medium">
            Strict 5-agent active limit enforced atomically
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          {VALID_SLOTS.map(slotName => {
            const slotInfo = (summary.slots || []).find(s => s.slot === slotName);
            const isOccupied = slotInfo?.isOccupied;
            return (
              <div
                key={slotName}
                className={`p-3 rounded-2xl border transition ${
                  isOccupied
                    ? 'bg-emerald-50/50 border-emerald-200'
                    : 'bg-slate-50 border-dashed border-gray-300'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-mono font-bold text-xs text-slate-900">{slotName}</span>
                  <span className={`w-2 h-2 rounded-full ${isOccupied ? 'bg-emerald-500 animate-pulse' : 'bg-gray-300'}`} />
                </div>
                {isOccupied ? (
                  <div>
                    <p className="text-xs font-bold text-slate-900 truncate">{slotInfo.assignedTo?.name || 'Assigned'}</p>
                    <p className="text-[10px] text-slate-500 truncate font-mono">{slotInfo.assignedTo?.email || slotInfo.assignedTo?.mobile || 'Active'}</p>
                  </div>
                ) : (
                  <div>
                    <p className="text-xs font-bold text-slate-400">Available Slot</p>
                    <button
                      onClick={() => setShowCreateModal(true)}
                      className="mt-1 text-[10px] font-bold text-emerald-700 hover:text-emerald-800 underline"
                    >
                      + Assign
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <AdminStatCard
          label="Total Agents"
          value={summary.totalAgents}
          icon={FiUsers}
          accent="amber"
          onClick={() => { setStatusFilter('all'); setPage(1); }}
        />
        <AdminStatCard
          label="Active Agents"
          value={summary.activeAgents}
          icon={FiUserCheck}
          accent="emerald"
          onClick={() => { setStatusFilter('active'); setPage(1); }}
        />
        <AdminStatCard
          label="Blocked"
          value={summary.blockedAgents}
          icon={FiUserX}
          accent="rose"
          onClick={() => { setStatusFilter('blocked'); setPage(1); }}
        />
        <AdminStatCard
          label="Deactivated"
          value={summary.deactivatedAgents || 0}
          icon={FiTrash2}
          accent="slate"
          onClick={() => { setStatusFilter('deactivated'); setPage(1); }}
        />
      </div>

      {/* 4. Filters */}
      <div className="bg-white p-4 rounded-3xl border border-gray-200 shadow-2xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-1 relative">
            <input
              type="text"
              placeholder="Search by ID, name, mobile..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-slate-900 focus:bg-white text-slate-900"
            />
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-slate-900 p-0.5"
              >
                <FiX className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <select
            value={statusFilter}
            onChange={e => { setStatusFilter(e.target.value); setPage(1); }}
            className="p-2 bg-slate-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-slate-900 text-slate-800"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="blocked">Blocked Only</option>
            <option value="deactivated">Deactivated Only</option>
          </select>

          <select
            value={sortBy}
            onChange={e => { setSortBy(e.target.value); setPage(1); }}
            className="p-2 bg-slate-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-slate-900 text-slate-900"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="agentId_asc">Agent ID A → Z</option>
            <option value="name_asc">Name A → Z</option>
          </select>
        </div>

        {isFiltered && (
          <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs">
            <span className="text-slate-500 font-semibold">{pagination.total} result{pagination.total !== 1 ? 's' : ''} found</span>
            <button
              onClick={() => { setSearch(''); setStatusFilter('all'); setSortBy('newest'); setPage(1); }}
              className="text-emerald-700 hover:text-emerald-800 font-bold underline flex items-center gap-1"
            >
              <FiRefreshCw className="w-3 h-3" /> Reset
            </button>
          </div>
        )}
      </div>

      {/* 5. Main Content */}
      {loading ? (
        <AdminLoadingState message="Loading delivery agents..." />
      ) : error ? (
        <AdminErrorState title="Unable to load agents" message={error} onRetry={fetchAgents} />
      ) : agents.length === 0 ? (
        <AdminEmptyState
          title={isFiltered ? 'No agents match your filter' : 'No delivery agents registered'}
          message={
            isFiltered
              ? 'Try changing your search terms or filters.'
              : 'Click "Add Delivery Agent" to provision the first agent slot (AGENT001).'
          }
          action={
            !isFiltered && (
              <button
                onClick={() => setShowCreateModal(true)}
                className="px-4 py-2 bg-slate-900 text-white font-bold text-xs rounded-xl flex items-center gap-2 mx-auto"
              >
                <FiPlus className="w-3.5 h-3.5" /> Provision First Agent
              </button>
            )
          }
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block bg-white rounded-3xl border border-gray-200 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 text-slate-500 uppercase font-bold bg-slate-50/70">
                    <th className="p-3.5 pl-5">Agent ID</th>
                    <th className="p-3.5">Name</th>
                    <th className="p-3.5">Mobile Number</th>
                    <th className="p-3.5">Mobile OTP Status</th>
                    <th className="p-3.5">Approval</th>
                    <th className="p-3.5">Account Status</th>
                    <th className="p-3.5">Deliveries</th>
                    <th className="p-3.5 pr-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {agents.map(agent => (
                    <tr key={agent._id} className="hover:bg-slate-50/70 transition">
                      {/* Agent ID Badge */}
                      <td className="p-3.5 pl-5">
                        <span className={`px-2.5 py-1 rounded-xl font-mono text-[11px] font-extrabold border ${
                          agent.agentId
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-100 text-slate-500 border-gray-200'
                        }`}>
                          {agent.agentId || 'LEGACY'}
                        </span>
                      </td>

                      {/* Name */}
                      <td className="p-3.5">
                        <p className="font-bold text-slate-900">{agent.name}</p>
                      </td>

                      {/* Mobile */}
                      <td className="p-3.5 font-mono text-slate-700 font-semibold">
                        {agent.mobile || <span className="text-slate-400 italic">None</span>}
                      </td>

                      {/* Mobile OTP Status */}
                      <td className="p-3.5">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                          agent.isMobileVerified
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}>
                          {agent.isMobileVerified ? 'Verified' : 'Pending OTP'}
                        </span>
                      </td>

                      {/* Approval Status */}
                      <td className="p-3.5">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          agent.agentApprovalStatus === 'APPROVED' || agent.agentApprovalStatus === 'ACTIVE'
                            ? 'bg-emerald-100 text-emerald-800'
                            : agent.agentApprovalStatus === 'REJECTED'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {agent.agentApprovalStatus || 'PENDING'}
                        </span>
                      </td>

                      {/* Account Status */}
                      <td className="p-3.5">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                          agent.status === 'active'
                            ? 'bg-emerald-100 text-emerald-800'
                            : agent.status === 'blocked'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}>
                          {agent.status === 'active' ? 'Active' : agent.status === 'blocked' ? 'Blocked' : 'Deactivated'}
                        </span>
                      </td>

                      {/* Deliveries stats */}
                      <td className="p-3.5">
                        <div className="flex items-center gap-1.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            agent.activeDeliveries > 0 ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-500'
                          }`}>
                            {agent.activeDeliveries || 0} active
                          </span>
                          <span className="text-slate-400 text-[10px]">/</span>
                          <span className="text-slate-700 font-semibold text-[10px]">
                            {agent.completedDeliveries || 0} done
                          </span>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="p-3.5 pr-5 text-right">
                        <div className="inline-flex items-center gap-1">
                          {/* View Full Profile */}
                          <button
                            onClick={() => setViewTarget(agent)}
                            title="View Agent Details"
                            className="p-1.5 rounded-xl border border-gray-200 hover:bg-slate-100 text-slate-600 transition"
                          >
                            <FiEye className="w-3.5 h-3.5" />
                          </button>

                          {/* Quick Approval / Rejection (if pending) */}
                          {agent.agentApprovalStatus === 'PENDING' && (
                            <>
                              <button
                                onClick={() => handleApprovalAction(agent, 'APPROVED')}
                                title="Approve Agent"
                                className="p-1.5 rounded-xl border border-emerald-200 hover:bg-emerald-50 text-emerald-700 transition"
                              >
                                <FiCheckCircle className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleApprovalAction(agent, 'REJECTED')}
                                title="Reject Agent"
                                className="p-1.5 rounded-xl border border-rose-200 hover:bg-rose-50 text-rose-700 transition"
                              >
                                <FiXCircle className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}

                          {/* Edit Details */}
                          <button
                            onClick={() => setEditTarget(agent)}
                            title="Edit Agent Profile"
                            className="p-1.5 rounded-xl border border-gray-200 hover:bg-slate-100 text-slate-600 transition"
                          >
                            <FiEdit className="w-3.5 h-3.5" />
                          </button>

                          {/* Toggle Status (Active / Blocked) */}
                          <button
                            onClick={() => toggleStatus(agent)}
                            title={agent.status === 'active' ? 'Block Agent' : 'Activate Agent'}
                            className={`p-1.5 rounded-xl border transition ${
                              agent.status === 'active'
                                ? 'border-rose-200 text-rose-700 hover:bg-rose-50'
                                : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                            }`}
                          >
                            {agent.status === 'active' ? <FiToggleLeft className="w-3.5 h-3.5" /> : <FiToggleRight className="w-3.5 h-3.5" />}
                          </button>

                          {/* Remove / Soft Deactivate */}
                          {agent.status !== 'deactivated' && (
                            <button
                              onClick={() => setRemoveTarget(agent)}
                              title="Remove Agent from Active Fleet"
                              className="p-1.5 rounded-xl border border-gray-200 hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition"
                            >
                              <FiTrash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {agents.map(agent => (
              <div key={agent._id} className="bg-white rounded-2xl border border-gray-200 p-4 shadow-2xs space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-lg bg-slate-900 text-white font-mono text-[10px] font-bold">
                      {agent.agentId || 'LEGACY'}
                    </span>
                    <span className="font-bold text-sm text-slate-900">{agent.name}</span>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                    agent.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                  }`}>
                    {agent.status}
                  </span>
                </div>

                <div className="space-y-1 text-xs text-slate-600">
                  <p className="font-mono font-bold text-slate-800">{agent.mobile || 'No mobile'}</p>
                  <div className="flex items-center gap-2 pt-0.5">
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold border ${
                      agent.isMobileVerified ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}>
                      {agent.isMobileVerified ? 'Verified' : 'Pending OTP'}
                    </span>
                    <span className="text-[10px] text-slate-500 font-semibold">
                      Approval: <span className="font-bold text-slate-700">{agent.agentApprovalStatus || 'PENDING'}</span>
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 font-medium pt-0.5">
                    {agent.activeDeliveries || 0} active • {agent.completedDeliveries || 0} completed
                  </p>
                </div>

                <div className="flex items-center gap-1.5 pt-2 border-t border-gray-100">
                  <button
                    onClick={() => setViewTarget(agent)}
                    className="flex-1 py-1.5 text-xs font-bold rounded-xl border border-gray-200 text-slate-700 hover:bg-slate-50"
                  >
                    View
                  </button>
                  <button
                    onClick={() => setEditTarget(agent)}
                    className="flex-1 py-1.5 text-xs font-bold rounded-xl border border-gray-200 text-slate-700 hover:bg-slate-50"
                  >
                    Edit
                  </button>
                  {agent.agentApprovalStatus === 'PENDING' ? (
                    <button
                      onClick={() => handleApprovalAction(agent, 'APPROVED')}
                      className="flex-1 py-1.5 text-xs font-bold rounded-xl bg-emerald-600 text-white hover:bg-emerald-700"
                    >
                      Approve
                    </button>
                  ) : (
                    <button
                      onClick={() => toggleStatus(agent)}
                      className={`flex-1 py-1.5 text-xs font-bold rounded-xl border ${
                        agent.status === 'active' ? 'border-rose-200 text-rose-700' : 'border-emerald-200 text-emerald-700'
                      }`}
                    >
                      {agent.status === 'active' ? 'Block' : 'Activate'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <span className="text-xs text-slate-500 font-semibold">
                Page {page} of {pagination.totalPages} ({pagination.total} agents)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  disabled={page === 1}
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  className="px-3 py-1.5 bg-white border border-gray-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                >
                  <FiChevronLeft className="w-4 h-4" /> Previous
                </button>
                <button
                  disabled={page === pagination.totalPages}
                  onClick={() => setPage(p => Math.min(pagination.totalPages, p + 1))}
                  className="px-3 py-1.5 bg-white border border-gray-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                >
                  Next <FiChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Modals */}
      {showCreateModal && (
        <CreateAgentModal
          availableSlots={availableSlots}
          activeCount={summary.activeAgents || 0}
          onClose={() => setShowCreateModal(false)}
          onCreated={fetchAgents}
        />
      )}

      {viewTarget && (
        <ViewAgentModal
          agent={viewTarget}
          onClose={() => setViewTarget(null)}
          onApprovalChanged={fetchAgents}
          onStatusChanged={fetchAgents}
        />
      )}

      {editTarget && (
        <EditAgentModal
          agent={editTarget}
          onClose={() => setEditTarget(null)}
          onUpdated={fetchAgents}
        />
      )}

      {removeTarget && (
        <RemoveAgentModal
          agent={removeTarget}
          onClose={() => setRemoveTarget(null)}
          onRemoved={fetchAgents}
        />
      )}
    </div>
  );
}
