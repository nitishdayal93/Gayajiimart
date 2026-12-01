import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../../services/api';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import AdminStatCard from '../../components/admin/AdminStatCard';
import AdminLoadingState from '../../components/admin/AdminLoadingState';
import AdminErrorState from '../../components/admin/AdminErrorState';
import {
  FiArrowLeft,
  FiUser,
  FiMail,
  FiPhone,
  FiCalendar,
  FiShoppingBag,
  FiCheckCircle,
  FiXCircle,
  FiClock,
  FiDollarSign,
  FiMapPin,
  FiLock,
  FiUnlock,
  FiAlertTriangle,
  FiX,
  FiExternalLink,
  FiCopy,
  FiCheck
} from 'react-icons/fi';

export default function CustomerDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [customer, setCustomer] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [orderSummary, setOrderSummary] = useState({
    totalOrders: 0,
    deliveredOrders: 0,
    cancelledOrders: 0,
    pendingOrders: 0,
    totalSpent: 0
  });
  const [recentOrders, setRecentOrders] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Block modal state
  const [showBlockModal, setShowBlockModal] = useState(false);
  const [blockReason, setBlockReason] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const [copiedId, setCopiedId] = useState(false);

  useEffect(() => {
    fetchCustomerDetails();
  }, [id]);

  const fetchCustomerDetails = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get(`/admin/customers/${id}`);
      if (res.data.success) {
        setCustomer(res.data.customer);
        setAddresses(res.data.addresses || []);
        if (res.data.orderSummary) setOrderSummary(res.data.orderSummary);
        setRecentOrders(res.data.recentOrders || []);
      }
    } catch (err) {
      console.error('Error fetching customer detail:', err);
      setError(err.response?.data?.message || 'Customer not found');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!customer) return;
    try {
      setUpdatingStatus(true);
      const newStatus = customer.status === 'blocked' ? 'active' : 'blocked';
      const res = await api.put(`/admin/customers/${customer._id}/status`, {
        status: newStatus,
        reason: blockReason
      });

      if (res.data.success) {
        setShowBlockModal(false);
        setBlockReason('');
        setCustomer(res.data.user);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error updating status');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) return <AdminLoadingState message="Loading customer profile..." />;
  if (error) return <AdminErrorState message={error} onRetry={fetchCustomerDetails} />;
  if (!customer) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Back button & Page Header */}
      <div className="space-y-2">
        <button
          onClick={() => navigate('/admin/customers')}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 transition-colors"
        >
          <FiArrowLeft /> Back to Customers
        </button>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-gray-200 shadow-2xs">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-slate-900 text-white flex items-center justify-center text-xl font-black shrink-0">
              {customer.name?.charAt(0).toUpperCase() || 'C'}
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">{customer.name}</h1>
                <span className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] uppercase tracking-wide ${
                  customer.status === 'blocked' ? 'bg-rose-100 text-rose-800 border border-rose-200' : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                }`}>
                  {customer.status || 'active'}
                </span>
              </div>
              <p className="text-xs text-gray-500 font-medium mt-0.5">
                Customer since {new Date(customer.createdAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowBlockModal(true)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-2xs ${
                customer.status === 'blocked'
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'bg-rose-600 text-white hover:bg-rose-700'
              }`}
            >
              {customer.status === 'blocked' ? 'Unblock Account' : 'Block Account'}
            </button>
          </div>
        </div>
      </div>

      {/* Order Summary Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <AdminStatCard
          label="Total Orders"
          value={orderSummary.totalOrders}
          icon={FiShoppingBag}
          accent="slate"
        />
        <AdminStatCard
          label="Delivered"
          value={orderSummary.deliveredOrders}
          icon={FiCheckCircle}
          accent="emerald"
        />
        <AdminStatCard
          label="Pending / Processing"
          value={orderSummary.pendingOrders}
          icon={FiClock}
          accent="amber"
        />
        <AdminStatCard
          label="Cancelled"
          value={orderSummary.cancelledOrders}
          icon={FiXCircle}
          accent="rose"
        />
        <AdminStatCard
          label="Total Spent"
          value={`₹${(orderSummary.totalSpent || 0).toLocaleString('en-IN')}`}
          icon={FiDollarSign}
          accent="emerald"
        />
      </div>

      {/* Profile Info & Address Sections Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Information */}
        <div className="bg-white p-5 rounded-3xl border border-gray-200 shadow-2xs space-y-4">
          <h2 className="text-sm font-extrabold text-slate-900 border-b border-gray-100 pb-2">
            Profile Information
          </h2>

          <div className="space-y-3 text-xs">
            <div className="flex items-start gap-3">
              <FiUser className="text-gray-400 mt-0.5 text-sm" />
              <div>
                <span className="text-gray-400 font-medium text-[10px] uppercase block">Full Name</span>
                <span className="font-bold text-slate-900">{customer.name}</span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <FiMail className="text-gray-400 mt-0.5 text-sm" />
              <div>
                <span className="text-gray-400 font-medium text-[10px] uppercase block">Email Address</span>
                <span className="font-bold text-slate-900 break-all">{customer.email}</span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <FiPhone className="text-gray-400 mt-0.5 text-sm" />
              <div>
                <span className="text-gray-400 font-medium text-[10px] uppercase block">Mobile Phone</span>
                <span className="font-mono font-bold text-slate-900">{customer.mobile || 'N/A'}</span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <FiCalendar className="text-gray-400 mt-0.5 text-sm" />
              <div>
                <span className="text-gray-400 font-medium text-[10px] uppercase block">Joined Date</span>
                <span className="font-medium text-slate-700">{formatDate(customer.createdAt)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Saved Customer Addresses */}
        <div className="lg:col-span-2 bg-white p-5 rounded-3xl border border-gray-200 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-2">
            <h2 className="text-sm font-extrabold text-slate-900">
              Saved Addresses ({addresses.length})
            </h2>
          </div>

          {addresses.length === 0 ? (
            <div className="p-6 text-center text-xs text-gray-400 font-medium">
              No saved addresses found for this customer.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {addresses.map((addr) => (
                <div
                  key={addr._id}
                  className="p-3.5 rounded-2xl border border-gray-100 bg-slate-50/70 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 bg-slate-900 text-white font-extrabold text-[9px] rounded-md uppercase">
                      {addr.addressType || 'HOME'}
                    </span>
                    {addr.isDefault && (
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                        Default
                      </span>
                    )}
                  </div>

                  <div>
                    <p className="font-bold text-slate-900">{addr.fullName}</p>
                    <p className="text-gray-500 font-mono text-[11px]">{addr.phone}</p>
                  </div>

                  <p className="text-gray-600 leading-snug">
                    {addr.addressLine}, {addr.areaLandmark}<br />
                    {addr.city}, {addr.state} - <span className="font-mono font-bold">{addr.pincode}</span>
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Orders Section */}
      <div className="bg-white p-5 rounded-3xl border border-gray-200 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-100 pb-3">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">Recent Customer Orders</h2>
            <p className="text-xs text-gray-500">Showing recent orders placed by this customer</p>
          </div>

          <Link
            to={`/admin/orders?customer=${customer._id}`}
            className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-800 hover:underline"
          >
            View All Orders in Admin <FiExternalLink />
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <div className="p-8 text-center text-xs text-gray-400 font-medium">
            This customer has not placed any orders yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-200 text-slate-500 font-bold text-[11px] uppercase tracking-wider bg-slate-50/80">
                  <th className="p-3">Order ID</th>
                  <th className="p-3">Date</th>
                  <th className="p-3 text-center">Items</th>
                  <th className="p-3 text-right">Total</th>
                  <th className="p-3 text-center">Payment</th>
                  <th className="p-3 text-center">Status</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-xs">
                {recentOrders.map((o) => (
                  <tr key={o._id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="p-3 font-mono font-extrabold text-slate-900">{o.orderId}</td>
                    <td className="p-3 text-gray-600 font-medium">{formatDate(o.createdAt)}</td>
                    <td className="p-3 text-center font-bold text-slate-800">{o.itemsCount || 0}</td>
                    <td className="p-3 text-right font-extrabold text-emerald-700">₹{(o.totalAmount || 0).toLocaleString('en-IN')}</td>
                    <td className="p-3 text-center">
                      <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                        o.paymentStatus === 'Paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {o.paymentStatus || 'Pending'}
                      </span>
                    </td>
                    <td className="p-3 text-center">
                      <span className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] uppercase ${
                        o.orderStatus === 'Delivered'
                          ? 'bg-emerald-100 text-emerald-800'
                          : o.orderStatus === 'Cancelled'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}>
                        {o.orderStatus}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <button
                        onClick={() => navigate(`/admin/orders/${o._id}`)}
                        className="inline-flex items-center gap-1 px-3 py-1 bg-slate-900 text-white text-xs font-bold rounded-lg hover:bg-slate-800 transition-colors"
                      >
                        View Order
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Account Technical Details */}
      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs space-y-2 text-slate-600">
        <h3 className="font-bold text-slate-800">System Technical Details</h3>
        <div className="flex items-center gap-3 font-mono text-[11px]">
          <span>Internal Customer ID: <strong className="text-slate-900">{customer._id}</strong></span>
          <button
            onClick={() => copyToClipboard(customer._id)}
            className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800"
          >
            {copiedId ? <FiCheck className="text-emerald-600" /> : <FiCopy />}
          </button>
        </div>
      </div>

      {/* Confirmation Modal */}
      {showBlockModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-gray-200 shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-2xl flex items-center justify-center text-lg ${
                  customer.status === 'blocked' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                }`}>
                  <FiAlertTriangle />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    {customer.status === 'blocked' ? `Unblock ${customer.name}?` : `Block ${customer.name}?`}
                  </h3>
                  <p className="text-xs text-gray-500 font-mono">{customer.email}</p>
                </div>
              </div>
              <button
                onClick={() => setShowBlockModal(false)}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <FiX className="text-lg" />
              </button>
            </div>

            <div className="text-xs text-slate-600 space-y-2 bg-slate-50 p-3 rounded-2xl border border-slate-100">
              {customer.status === 'blocked' ? (
                <p>Unblocking will restore customer account access. Orders and saved addresses remain preserved.</p>
              ) : (
                <p>Blocked customers will not be able to log in or place new orders. All existing orders, order history, and address records remain preserved.</p>
              )}
            </div>

            {customer.status !== 'blocked' && (
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Reason for blocking (Optional)</label>
                <textarea
                  rows={2}
                  value={blockReason}
                  onChange={(e) => setBlockReason(e.target.value)}
                  placeholder="e.g. Repeated fraudulent order attempts"
                  className="w-full p-2.5 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-rose-500 outline-none"
                />
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                onClick={() => setShowBlockModal(false)}
                disabled={updatingStatus}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-gray-100 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleToggleStatus}
                disabled={updatingStatus}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold text-white transition-colors ${
                  customer.status === 'blocked'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {updatingStatus
                  ? 'Updating account...'
                  : customer.status === 'blocked'
                  ? 'Confirm Unblock'
                  : 'Confirm Block Customer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
