import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import SEO from '../../components/SEO';
import api from '../../services/api';
import {
  FiTruck,
  FiPackage,
  FiMapPin,
  FiUser,
  FiClock,
  FiCheckCircle,
  FiChevronRight,
  FiLogOut,
  FiRefreshCw,
  FiAlertCircle,
  FiPhone
} from 'react-icons/fi';

export default function AgentDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [summary, setSummary] = useState({ activeCount: 0, deliveredCount: 0, totalCount: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('active'); // 'active' | 'delivered' | 'all'

  useEffect(() => {
    fetchOrders();
  }, [activeTab]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get(`/agent/orders?status=${activeTab}&limit=50`);
      if (res.data.success) {
        setOrders(res.data.orders || []);
        if (res.data.summary) {
          setSummary(res.data.summary);
        }
      }
    } catch (err) {
      console.error('fetchOrders Error:', err);
      setError(err.response?.data?.message || 'Failed to fetch assigned deliveries.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/agent/login');
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Out for Delivery':
        return 'bg-amber-500/20 text-amber-300 border-amber-500/30 animate-pulse';
      case 'Delivered':
        return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30';
      case 'Packed':
      case 'Processing':
        return 'bg-blue-500/20 text-blue-300 border-blue-500/30';
      default:
        return 'bg-slate-700 text-slate-300 border-slate-600';
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-16">
      <SEO title="Delivery Agent Dashboard — Gaya Jii Mart" noindex={true} />

      {/* Top Mobile App Bar */}
      <header className="sticky top-0 z-30 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 px-4 py-3.5">
        <div className="max-w-xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center font-bold text-sm">
              <FiTruck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-sm font-extrabold text-white leading-tight">
                {user?.name || 'Delivery Partner'}
              </h1>
              <p className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1 font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping inline-block" />
                Active Agent &bull; {user?.mobile || 'Golbigha Hub'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={fetchOrders}
              disabled={loading}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
              title="Refresh Orders"
              aria-label="Refresh Orders"
            >
              <FiRefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-amber-400' : ''}`} />
            </button>
            <button
              onClick={handleLogout}
              className="p-2 rounded-xl bg-slate-800 hover:bg-rose-950/40 text-slate-400 hover:text-rose-400 border border-transparent hover:border-rose-900/40 transition"
              title="Sign Out"
              aria-label="Sign Out"
            >
              <FiLogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-xl mx-auto px-4 pt-4 space-y-4">
        {/* Metric Summary Cards */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3">
            <p className="text-xl font-black text-amber-400 font-mono">{summary.activeCount}</p>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Active</p>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3">
            <p className="text-xl font-black text-emerald-400 font-mono">{summary.deliveredCount}</p>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Delivered</p>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3">
            <p className="text-xl font-black text-white font-mono">{summary.totalCount}</p>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Total</p>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="bg-slate-900 p-1 rounded-2xl border border-slate-800 flex gap-1 text-xs font-bold">
          <button
            onClick={() => setActiveTab('active')}
            className={`flex-1 py-2 rounded-xl transition ${
              activeTab === 'active'
                ? 'bg-amber-500 text-slate-950 shadow-md font-extrabold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Active Deliveries ({summary.activeCount})
          </button>
          <button
            onClick={() => setActiveTab('delivered')}
            className={`flex-1 py-2 rounded-xl transition ${
              activeTab === 'delivered'
                ? 'bg-amber-500 text-slate-950 shadow-md font-extrabold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Completed ({summary.deliveredCount})
          </button>
          <button
            onClick={() => setActiveTab('all')}
            className={`flex-1 py-2 rounded-xl transition ${
              activeTab === 'all'
                ? 'bg-amber-500 text-slate-950 shadow-md font-extrabold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            All
          </button>
        </div>

        {/* Error State */}
        {error && (
          <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-xs text-rose-400 flex items-center gap-3">
            <FiAlertCircle className="w-5 h-5 shrink-0" />
            <div className="flex-1">
              <p className="font-bold">{error}</p>
            </div>
            <button
              onClick={fetchOrders}
              className="px-3 py-1 bg-rose-500/20 text-rose-300 font-bold rounded-lg text-xs"
            >
              Retry
            </button>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="py-16 text-center space-y-3">
            <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="text-xs text-slate-400 font-bold">Loading assigned deliveries...</p>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && orders.length === 0 && (
          <div className="py-16 px-4 bg-slate-900 border border-slate-800 rounded-3xl text-center space-y-3">
            <div className="w-14 h-14 bg-slate-800 text-slate-500 rounded-3xl flex items-center justify-center text-2xl mx-auto">
              <FiPackage />
            </div>
            <h3 className="text-base font-extrabold text-white">No Assigned Orders</h3>
            <p className="text-xs text-slate-400 max-w-xs mx-auto">
              {activeTab === 'active'
                ? 'You have no active orders to deliver right now. New assignments will appear here.'
                : 'No orders found for this filter.'}
            </p>
          </div>
        )}

        {/* Orders List */}
        {!loading && !error && orders.length > 0 && (
          <div className="space-y-3">
            {orders.map((ord) => (
              <div
                key={ord._id}
                className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-3xl p-4 sm:p-5 shadow-lg space-y-3 transition"
              >
                {/* Header: Order ID & Status Badge */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-black text-sm text-white">
                      #{ord.orderId}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border uppercase tracking-wider ${getStatusBadge(
                        ord.orderStatus
                      )}`}
                    >
                      {ord.orderStatus}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-black text-amber-400 font-mono">
                      ₹{ord.totalAmount}
                    </span>
                    <span className="text-[10px] text-slate-400 block font-bold">
                      {ord.paymentMethod} &bull; {ord.paymentStatus}
                    </span>
                  </div>
                </div>

                {/* Customer & Address Preview */}
                <div className="p-3 bg-slate-950/60 rounded-2xl border border-slate-800/80 space-y-1.5 text-xs">
                  <div className="flex items-center gap-2 text-slate-300 font-bold">
                    <FiUser className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>{ord.shippingAddress?.fullName || 'Customer'}</span>
                    {ord.shippingAddress?.phone && (
                      <span className="font-mono text-slate-400 text-[11px] font-normal">
                        ({ord.shippingAddress.phone})
                      </span>
                    )}
                  </div>

                  <div className="flex items-start gap-2 text-slate-400 text-[11px] leading-relaxed">
                    <FiMapPin className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                    <span className="line-clamp-2">
                      {ord.shippingAddress?.addressLine}, {ord.shippingAddress?.areaLandmark},{' '}
                      {ord.shippingAddress?.city} — {ord.shippingAddress?.pincode}
                    </span>
                  </div>
                </div>

                {/* Items Summary & Action */}
                <div className="flex items-center justify-between pt-1">
                  <div className="text-[11px] text-slate-400 font-medium">
                    <span className="font-bold text-slate-200">
                      {ord.orderItems?.length || 0} {ord.orderItems?.length === 1 ? 'item' : 'items'}
                    </span>{' '}
                    &bull;{' '}
                    <span className="truncate inline-block max-w-[160px] align-bottom">
                      {ord.orderItems?.[0]?.name}
                      {ord.orderItems?.length > 1 ? ` +${ord.orderItems.length - 1} more` : ''}
                    </span>
                  </div>

                  <Link
                    to={`/agent/orders/${ord._id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl text-xs transition shadow-md"
                  >
                    <span>View & Manage</span>
                    <FiChevronRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

