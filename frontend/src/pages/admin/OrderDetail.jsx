import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import AdminLoadingState from '../../components/admin/AdminLoadingState';
import AdminErrorState from '../../components/admin/AdminErrorState';
import {
  FiArrowLeft,
  FiBox,
  FiUser,
  FiMapPin,
  FiCreditCard,
  FiTruck,
  FiCheckCircle,
  FiXCircle,
  FiClock,
  FiAlertCircle,
  FiEdit3,
  FiTag,
  FiSend,
  FiUserCheck,
  FiPhone,
  FiMail
} from 'react-icons/fi';

const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Processing',
  'Packed',
  'Out for Delivery',
  'Delivered',
  'Cancelled'
];

export default function OrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  // State
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Status Update Form State
  const [selectedStatus, setSelectedStatus] = useState('');
  const [selectedPaymentStatus, setSelectedPaymentStatus] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [courierName, setCourierName] = useState('');
  const [statusNote, setStatusNote] = useState('');

  const [updating, setUpdating] = useState(false);
  const [updateMessage, setUpdateMessage] = useState({ type: '', text: '' });

  // Confirmation Modal
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, targetStatus: '' });

  // Delivery Agent Assignment State
  const [agents, setAgents] = useState([]);
  const [agentsLoading, setAgentsLoading] = useState(false);
  const [selectedAgentId, setSelectedAgentId] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [assignMessage, setAssignMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    fetchOrderDetail();
    fetchActiveAgents();
  }, [id]);

  const fetchActiveAgents = async () => {
    try {
      setAgentsLoading(true);
      const res = await api.get('/admin/agents?status=active&limit=100');
      if (res.data.success && Array.isArray(res.data.agents)) {
        setAgents(res.data.agents);
      }
    } catch (err) {
      console.error('fetchActiveAgents Error:', err);
    } finally {
      setAgentsLoading(false);
    }
  };

  const fetchOrderDetail = async () => {
    try {
      setLoading(true);
      setError(null);

      const res = await api.get(`/orders/${id}`);

      if (res.data.success && res.data.order) {
        const ord = res.data.order;
        setOrder(ord);
        setSelectedStatus(ord.orderStatus || 'Pending');
        setSelectedPaymentStatus(ord.paymentStatus || 'Pending');
        setTrackingNumber(ord.trackingNumber || '');
        setCourierName(ord.courierName || '');
        if (ord.assignedAgent) {
          setSelectedAgentId(ord.assignedAgent._id || ord.assignedAgent);
        }
      } else {
        setError('Order not found.');
      }
    } catch (err) {
      console.error('fetchOrderDetail Error:', err);
      setError('Unable to load order details. Please check connection.');
    } finally {
      setLoading(false);
    }
  };

  // Submit Delivery Agent Assignment
  const handleAssignAgent = async () => {
    if (!selectedAgentId || !order) return;

    try {
      setAssigning(true);
      setAssignMessage({ type: '', text: '' });

      const res = await api.put(`/orders/admin/${order._id}/assign`, {
        agentId: selectedAgentId
      });

      if (res.data.success && res.data.order) {
        setOrder(res.data.order);
        setAssignMessage({
          type: 'success',
          text: res.data.message || 'Delivery agent assigned successfully.'
        });
        if (res.data.order.assignedAgent) {
          setSelectedAgentId(res.data.order.assignedAgent._id || res.data.order.assignedAgent);
        }
      }
    } catch (err) {
      console.error('handleAssignAgent Error:', err);
      const msg = err.response?.data?.message || 'Failed to assign delivery agent.';
      setAssignMessage({ type: 'error', text: msg });
    } finally {
      setAssigning(false);
    }
  };

  // Submit Status / Payment Update
  const handleUpdateStatusSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!order) return;

    try {
      setUpdating(true);
      setUpdateMessage({ type: '', text: '' });

      const payload = {
        orderStatus: selectedStatus,
        paymentStatus: selectedPaymentStatus,
        trackingNumber: trackingNumber.trim(),
        courierName: courierName.trim(),
        note: statusNote.trim()
      };

      const res = await api.put(`/orders/admin/${order._id}/status`, payload);

      if (res.data.success) {
        setOrder(res.data.order);
        setUpdateMessage({ type: 'success', text: `Order status updated to ${res.data.order.orderStatus} successfully.` });
        setConfirmModal({ isOpen: false, targetStatus: '' });
        setStatusNote('');
      }
    } catch (err) {
      console.error('Update Order Error:', err);
      const msg = err.response?.data?.message || 'Failed to update order status.';
      setUpdateMessage({ type: 'error', text: msg });
      setConfirmModal({ isOpen: false, targetStatus: '' });
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return <AdminLoadingState message="Fetching complete order details..." />;
  }

  if (error || !order) {
    return <AdminErrorState title="Unable to load order" message={error || 'Order not found'} onRetry={fetchOrderDetail} />;
  }

  const isDelivered = order.orderStatus === 'Delivered';
  const isCancelled = order.orderStatus === 'Cancelled';

  return (
    <div className="space-y-6 pb-16 max-w-6xl mx-auto">
      {/* 1. Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-gray-200">
        <div className="flex items-center gap-3">
          <Link
            to="/admin/orders"
            className="p-2 bg-white border border-gray-200 rounded-xl text-slate-700 hover:bg-slate-100 transition"
            title="Back to Order List"
          >
            <FiArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-extrabold text-slate-900 font-mono">Order #{order.orderId}</h1>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                  isDelivered
                    ? 'bg-emerald-100 text-emerald-800'
                    : isCancelled
                    ? 'bg-rose-100 text-rose-800'
                    : 'bg-amber-100 text-amber-900'
                }`}
              >
                {order.orderStatus}
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Placed on {new Date(order.createdAt).toLocaleString()}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-500">Payment:</span>
          <span
            className={`px-3 py-1 rounded-xl text-xs font-extrabold border ${
              order.paymentStatus === 'Paid'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}
          >
            {order.paymentMethod} ({order.paymentStatus})
          </span>
        </div>
      </div>

      {/* Alert Messages */}
      {updateMessage.text && (
        <div
          className={`p-4 rounded-2xl text-xs font-bold flex items-center gap-2.5 ${
            updateMessage.type === 'error'
              ? 'bg-rose-50 border border-rose-200 text-rose-800'
              : 'bg-emerald-50 border border-emerald-200 text-emerald-800'
          }`}
        >
          {updateMessage.type === 'error' ? <FiAlertCircle className="w-4 h-4 text-rose-600" /> : <FiCheckCircle className="w-4 h-4 text-emerald-600" />}
          <span>{updateMessage.text}</span>
        </div>
      )}

      {/* 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Ordered Items & Tracking Timeline */}
        <div className="lg:col-span-2 space-y-6">
          {/* Ordered Items Table / List */}
          <div className="bg-white rounded-3xl border border-gray-200 p-5 sm:p-6 shadow-2xs space-y-4">
            <h2 className="text-sm font-extrabold text-slate-900 pb-2 border-b border-gray-100 flex items-center gap-2">
              <FiBox className="text-amber-500" />
              <span>Order Items ({order.orderItems?.length || 0})</span>
            </h2>

            <div className="divide-y divide-gray-100">
              {order.orderItems?.map((item, idx) => (
                <div key={idx} className="py-3.5 first:pt-0 last:pb-0 flex items-center gap-4">
                  <img
                    src={item.image || 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=300&q=80'}
                    alt={item.name}
                    className="w-14 h-14 object-cover rounded-xl border border-gray-200 shrink-0 bg-slate-100"
                  />

                  <div className="min-w-0 flex-1 space-y-0.5">
                    <h3 className="font-extrabold text-slate-900 text-xs truncate">{item.name}</h3>
                    <p className="text-[11px] text-slate-500 font-semibold">
                      ₹{item.price} × {item.quantity} {item.quantity > 1 ? 'items' : 'item'}
                    </p>
                  </div>

                  <div className="text-right font-extrabold text-slate-900 text-sm">
                    ₹{item.price * item.quantity}
                  </div>
                </div>
              ))}
            </div>

            {/* Pricing Summary */}
            <div className="pt-4 border-t border-gray-200 space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Items Subtotal</span>
                <span className="font-semibold text-slate-900">₹{order.itemsPrice || order.totalAmount}</span>
              </div>

              {order.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>Coupon Discount {order.couponCode ? `(${order.couponCode})` : ''}</span>
                  <span>-₹{order.discountAmount}</span>
                </div>
              )}

              <div className="flex justify-between text-slate-600">
                <span>Delivery Charge</span>
                <span className="font-semibold text-slate-900">
                  {order.deliveryCharge > 0 ? `₹${order.deliveryCharge}` : 'FREE Delivery'}
                </span>
              </div>

              <div className="flex justify-between text-sm font-extrabold text-slate-900 pt-2 border-t border-gray-100">
                <span>Total Amount Paid/Due</span>
                <span className="text-emerald-700 text-base">₹{order.totalAmount}</span>
              </div>
            </div>
          </div>

          {/* Tracking History Timeline */}
          <div className="bg-white rounded-3xl border border-gray-200 p-5 sm:p-6 shadow-2xs space-y-4">
            <h2 className="text-sm font-extrabold text-slate-900 pb-2 border-b border-gray-100 flex items-center gap-2">
              <FiClock className="text-blue-500" />
              <span>Order Tracking Timeline</span>
            </h2>

            <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-gray-200">
              {order.trackingHistory?.map((th, idx) => (
                <div key={idx} className="relative">
                  <div className="absolute -left-6 top-0.5 w-4 h-4 rounded-full bg-slate-900 border-2 border-white text-white flex items-center justify-center text-[8px] font-bold">
                    ✓
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-slate-900 text-xs">{th.status}</span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(th.timestamp).toLocaleString()}
                      </span>
                    </div>
                    {th.note && <p className="text-[11px] text-slate-600 mt-0.5 font-medium">{th.note}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right 1 Column: Customer Info, Shipping Address & Status Management */}
        <div className="space-y-6">
          {/* Status Update Control Card */}
          <div className="bg-white rounded-3xl border border-gray-200 p-5 shadow-2xs space-y-4">
            <h2 className="text-sm font-extrabold text-slate-900 pb-2 border-b border-gray-100 flex items-center gap-2">
              <FiEdit3 className="text-emerald-600" />
              <span>Update Order Status</span>
            </h2>

            {isDelivered || isCancelled ? (
              <div className="p-3.5 bg-slate-50 border border-gray-200 rounded-2xl text-xs text-slate-600 font-semibold space-y-1">
                <p className="font-bold text-slate-900">
                  Status: {isDelivered ? 'Delivered' : 'Cancelled'}
                </p>
                <p className="text-[11px] text-slate-500">
                  {isDelivered
                    ? 'This order has been delivered and completed.'
                    : 'This order was cancelled and inventory stock restored.'}
                </p>
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Select Order Status</label>
                  <select
                    value={selectedStatus}
                    onChange={(e) => setSelectedStatus(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-gray-200 rounded-xl font-bold text-slate-900 focus:outline-none focus:border-slate-900"
                  >
                    {ORDER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Payment Status</label>
                  <select
                    value={selectedPaymentStatus}
                    onChange={(e) => setSelectedPaymentStatus(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-gray-200 rounded-xl font-bold text-slate-900 focus:outline-none focus:border-slate-900"
                  >
                    <option value="Pending">Pending Payment</option>
                    <option value="Paid">Paid</option>
                    <option value="Failed">Failed</option>
                    <option value="Refunded">Refunded</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Courier / Delivery Agent Name</label>
                  <input
                    type="text"
                    value={courierName}
                    onChange={(e) => setCourierName(e.target.value)}
                    placeholder="e.g. Gaya Express Delivery"
                    className="w-full p-2.5 bg-slate-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-slate-900"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Tracking AWB / Reference Code</label>
                  <input
                    type="text"
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    placeholder="e.g. GJM-TRK-9901"
                    className="w-full p-2.5 bg-slate-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-slate-900 font-mono"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Status Note (Optional)</label>
                  <input
                    type="text"
                    value={statusNote}
                    onChange={(e) => setStatusNote(e.target.value)}
                    placeholder="e.g. Dispatched with delivery agent"
                    className="w-full p-2.5 bg-slate-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-slate-900"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setConfirmModal({ isOpen: true, targetStatus: selectedStatus })}
                  disabled={updating}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-md transition-all flex items-center justify-center gap-1.5"
                >
                  <FiSend className="w-3.5 h-3.5" />
                  <span>Update Order Status</span>
                </button>
              </div>
            )}
          </div>

          {/* Delivery Agent Section */}
          <div className="bg-white rounded-3xl border border-gray-200 p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <FiTruck className="text-emerald-600" />
                <span>Delivery Agent</span>
              </h2>
              {order.assignedAgent ? (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800">
                  Assigned
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-100 text-slate-600">
                  Unassigned
                </span>
              )}
            </div>

            {/* In-Card Assignment Notification */}
            {assignMessage.text && (
              <div
                className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 ${
                  assignMessage.type === 'error'
                    ? 'bg-rose-50 border border-rose-200 text-rose-800'
                    : 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                }`}
              >
                {assignMessage.type === 'error' ? (
                  <FiAlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                ) : (
                  <FiCheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                )}
                <span>{assignMessage.text}</span>
              </div>
            )}

            {/* Currently Assigned Agent Card */}
            {order.assignedAgent ? (
              <div className="p-3.5 bg-emerald-50/50 border border-emerald-100 rounded-2xl space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-extrabold uppercase tracking-wide text-emerald-800">
                    Currently Assigned
                  </span>
                  <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-md">
                    {order.assignedAgent.status || 'active'}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-emerald-600 text-white rounded-xl flex items-center justify-center font-bold text-sm shadow-xs shrink-0">
                    {order.assignedAgent.name ? order.assignedAgent.name.charAt(0).toUpperCase() : 'A'}
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="font-extrabold text-slate-900 text-xs truncate">
                      {order.assignedAgent.name}
                    </p>
                    {order.assignedAgent.mobile && (
                      <p className="text-[11px] text-slate-600 font-semibold flex items-center gap-1.5 font-mono">
                        <FiPhone className="w-3 h-3 text-slate-400" />
                        {order.assignedAgent.mobile}
                      </p>
                    )}
                    {order.assignedAgent.email && (
                      <p className="text-[11px] text-slate-500 font-medium flex items-center gap-1.5 truncate">
                        <FiMail className="w-3 h-3 text-slate-400 shrink-0" />
                        {order.assignedAgent.email}
                      </p>
                    )}
                  </div>
                </div>
                {order.agentAssignedAt && (
                  <p className="text-[10px] text-slate-400 font-medium pt-1 border-t border-emerald-100/60">
                    Assigned: {new Date(order.agentAssignedAt).toLocaleString()}
                  </p>
                )}
              </div>
            ) : (
              <div className="p-3.5 bg-slate-50 border border-gray-100 rounded-2xl text-center space-y-1">
                <FiUserCheck className="w-6 h-6 text-slate-400 mx-auto" />
                <p className="text-xs font-bold text-slate-700">No Agent Assigned</p>
                <p className="text-[11px] text-slate-500">
                  Assign an active delivery agent to dispatch this order.
                </p>
              </div>
            )}

            {/* Assignment / Reassignment Controls */}
            {['Confirmed', 'Processing', 'Packed'].includes(order.orderStatus) ? (
              <div className="space-y-3 pt-1">
                <div>
                  <label className="font-bold text-slate-700 block text-xs mb-1">
                    {order.assignedAgent ? 'Reassign Delivery Agent' : 'Select Delivery Agent'}
                  </label>

                  {agentsLoading ? (
                    <div className="p-2.5 bg-slate-50 border border-gray-200 rounded-xl text-xs text-slate-500 flex items-center gap-2">
                      <div className="w-3.5 h-3.5 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
                      <span>Loading active agents...</span>
                    </div>
                  ) : agents.length === 0 ? (
                    <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 font-medium">
                      No active delivery agents found.{' '}
                      <Link to="/admin/agents" className="font-bold underline hover:text-amber-900">
                        Create agents
                      </Link>
                    </div>
                  ) : (
                    <select
                      value={selectedAgentId}
                      onChange={(e) => setSelectedAgentId(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 border border-gray-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-slate-900"
                    >
                      <option value="">-- Choose active delivery agent --</option>
                      {agents.map((ag) => (
                        <option key={ag._id} value={ag._id}>
                          {ag.name} ({ag.mobile}) {ag.activeDeliveries > 0 ? `• ${ag.activeDeliveries} active` : '• Available'}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleAssignAgent}
                  disabled={
                    assigning ||
                    !selectedAgentId ||
                    agentsLoading ||
                    (order.assignedAgent && (order.assignedAgent._id === selectedAgentId || order.assignedAgent === selectedAgentId))
                  }
                  className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 disabled:hover:bg-slate-900 text-white font-bold rounded-xl text-xs shadow-md transition-all flex items-center justify-center gap-1.5"
                >
                  {assigning ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>{order.assignedAgent ? 'Reassigning Agent...' : 'Assigning Agent...'}</span>
                    </>
                  ) : (
                    <>
                      <FiUserCheck className="w-3.5 h-3.5" />
                      <span>{order.assignedAgent ? 'Reassign Agent' : 'Assign Agent'}</span>
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="p-3 bg-slate-50 border border-gray-200 rounded-2xl text-xs text-slate-600 font-medium space-y-1">
                <p className="font-bold text-slate-800">Agent assignment disabled</p>
                <p className="text-[11px] text-slate-500">
                  {order.orderStatus === 'Delivered'
                    ? 'This order has already been delivered.'
                    : order.orderStatus === 'Cancelled'
                    ? 'Cancelled orders cannot be assigned to an agent.'
                    : order.orderStatus === 'Pending'
                    ? 'Orders must be confirmed before assigning an agent.'
                    : `Orders with status '${order.orderStatus}' cannot be assigned.`}
                </p>
              </div>
            )}
          </div>

          {/* Customer Information Card */}
          <div className="bg-white rounded-3xl border border-gray-200 p-5 shadow-2xs space-y-3">
            <h2 className="text-sm font-extrabold text-slate-900 pb-2 border-b border-gray-100 flex items-center gap-2">
              <FiUser className="text-indigo-600" />
              <span>Customer Info</span>
            </h2>

            <div className="space-y-1 text-xs">
              <p className="font-extrabold text-slate-900 text-sm">
                {order.shippingAddress?.fullName || order.user?.name || 'Customer'}
              </p>
              <p className="text-slate-600 font-medium">{order.user?.email || 'N/A'}</p>
              <p className="text-slate-600 font-mono">{order.shippingAddress?.phone || order.user?.mobile || 'N/A'}</p>
            </div>
          </div>

          {/* Preserved Delivery Address Card */}
          <div className="bg-white rounded-3xl border border-gray-200 p-5 shadow-2xs space-y-3">
            <h2 className="text-sm font-extrabold text-slate-900 pb-2 border-b border-gray-100 flex items-center gap-2">
              <FiMapPin className="text-rose-500" />
              <span>Preserved Shipping Address</span>
            </h2>

            {order.shippingAddress ? (
              <div className="text-xs text-slate-700 space-y-1 font-medium leading-relaxed">
                <p className="font-bold text-slate-900">{order.shippingAddress.fullName}</p>
                <p>{order.shippingAddress.addressLine}</p>
                <p>{order.shippingAddress.areaLandmark}</p>
                <p>
                  {order.shippingAddress.city}, {order.shippingAddress.state} — <span className="font-mono font-bold">{order.shippingAddress.pincode}</span>
                </p>
                <p className="text-slate-500 pt-1">Phone: {order.shippingAddress.phone}</p>
              </div>
            ) : (
              <p className="text-xs text-slate-500">No delivery address attached.</p>
            )}
          </div>
        </div>
      </div>

      {/* Status Confirmation Modal */}
      {confirmModal.isOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl relative">
            <h3 className="text-base font-extrabold text-slate-900">Confirm Order Status Update?</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to update Order #{order.orderId} status to{' '}
              <span className="font-bold text-slate-900">{confirmModal.targetStatus}</span>?
              {confirmModal.targetStatus === 'Cancelled' && (
                <span className="block text-rose-600 font-bold mt-1">
                  ⚠️ Cancelling this order will automatically restore stock inventory for all ordered items.
                </span>
              )}
            </p>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmModal({ isOpen: false, targetStatus: '' })}
                className="w-1/2 py-2.5 border border-gray-300 text-slate-700 rounded-xl font-bold text-xs hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleUpdateStatusSubmit}
                disabled={updating}
                className="w-1/2 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2"
              >
                {updating ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <span>Confirm Status Update</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
