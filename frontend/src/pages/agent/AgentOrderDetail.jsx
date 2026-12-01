import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import SEO from '../../components/SEO';
import api from '../../services/api';
import {
  FiArrowLeft,
  FiUser,
  FiPhone,
  FiMapPin,
  FiExternalLink,
  FiPackage,
  FiCreditCard,
  FiClock,
  FiCheckCircle,
  FiAlertCircle,
  FiTruck,
  FiNavigation
} from 'react-icons/fi';

export default function AgentOrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updating, setUpdating] = useState(false);
  const [updateMsg, setUpdateMsg] = useState({ type: '', text: '' });
  const [statusNote, setStatusNote] = useState('');
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, targetStatus: '' });

  useEffect(() => {
    fetchOrder();
  }, [id]);

  const fetchOrder = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get(`/agent/orders/${id}`);
      if (res.data.success && res.data.order) {
        setOrder(res.data.order);
      } else {
        setError('Order not found or not assigned to you.');
      }
    } catch (err) {
      console.error('fetchOrder Error:', err);
      setError(err.response?.data?.message || 'Failed to load order details.');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (targetStatus) => {
    try {
      setUpdating(true);
      setUpdateMsg({ type: '', text: '' });

      const res = await api.put(`/agent/orders/${id}/status`, {
        status: targetStatus,
        note: statusNote.trim()
      });

      if (res.data.success) {
        setUpdateMsg({
          type: 'success',
          text: `Order status updated to ${targetStatus} successfully.`
        });
        setConfirmModal({ isOpen: false, targetStatus: '' });
        setStatusNote('');
        await fetchOrder();
      }
    } catch (err) {
      console.error('handleStatusUpdate Error:', err);
      setUpdateMsg({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update order status.'
      });
      setConfirmModal({ isOpen: false, targetStatus: '' });
    } finally {
      setUpdating(false);
    }
  };

  // Build external map URL
  const getMapsUrl = () => {
    if (!order?.shippingAddress) return null;
    const { latitude, longitude, addressLine, areaLandmark, city, pincode } = order.shippingAddress;
    if (latitude && longitude) {
      return `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
    }
    const fullAddr = `${addressLine}, ${areaLandmark}, ${city}, Bihar ${pincode}, India`;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddr)}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 text-center">
        <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
        <p className="mt-4 text-xs font-bold text-slate-400">Loading delivery details...</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 text-center">
        <div className="w-16 h-16 bg-rose-500/10 text-rose-500 rounded-3xl flex items-center justify-center text-3xl mb-4 border border-rose-500/20">
          <FiAlertCircle />
        </div>
        <h2 className="text-xl font-extrabold text-white">Order Unavailable</h2>
        <p className="text-xs text-slate-400 max-w-sm mt-2 mb-6">{error || 'Order not found'}</p>
        <Link
          to="/agent/dashboard"
          className="px-5 py-2.5 bg-amber-500 text-slate-950 font-bold rounded-xl text-xs"
        >
          &larr; Back to Dashboard
        </Link>
      </div>
    );
  }

  const currentStatus = order.orderStatus;
  const isOutForDelivery = currentStatus === 'Out for Delivery';
  const isDelivered = currentStatus === 'Delivered';
  const isAssignableProgress = ['Confirmed', 'Processing', 'Packed', 'Shipped'].includes(currentStatus);

  const customerPhone = order.shippingAddress?.phone || order.user?.mobile;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-20">
      <SEO title={`Order #${order.orderId} Delivery — Gaya Jii Mart`} noindex={true} />

      {/* Top Mobile App Bar */}
      <header className="sticky top-0 z-30 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 px-4 py-3">
        <div className="max-w-xl mx-auto flex items-center justify-between">
          <button
            onClick={() => navigate('/agent/dashboard')}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition flex items-center gap-1.5 text-xs font-bold"
            aria-label="Back to Orders"
          >
            <FiArrowLeft className="w-4 h-4" />
            <span>Deliveries</span>
          </button>

          <div className="text-right">
            <span className="font-mono font-black text-xs text-white">#{order.orderId}</span>
            <span
              className={`block text-[10px] font-extrabold uppercase tracking-wider ${
                isDelivered
                  ? 'text-emerald-400'
                  : isOutForDelivery
                  ? 'text-amber-400'
                  : 'text-blue-400'
              }`}
            >
              {currentStatus}
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-xl mx-auto px-4 pt-4 space-y-4">
        {/* Update Feedback Messages */}
        {updateMsg.text && (
          <div
            className={`p-3.5 rounded-2xl text-xs font-bold flex items-center gap-2.5 ${
              updateMsg.type === 'error'
                ? 'bg-rose-500/10 border border-rose-500/30 text-rose-400'
                : 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'
            }`}
          >
            {updateMsg.type === 'error' ? (
              <FiAlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <FiCheckCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{updateMsg.text}</span>
          </div>
        )}

        {/* 1. Customer & Quick Actions Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-lg space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <FiUser className="text-amber-400" />
              <span>Customer Contact</span>
            </h2>
            <span className="text-[10px] text-slate-500 font-mono">
              Assigned: {new Date(order.agentAssignedAt || order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-base font-black text-white">
                {order.shippingAddress?.fullName || order.user?.name || 'Customer'}
              </p>
              {customerPhone ? (
                <p className="text-xs text-slate-400 font-mono font-medium mt-0.5">
                  {customerPhone}
                </p>
              ) : (
                <p className="text-xs text-slate-500 italic mt-0.5">No phone number recorded</p>
              )}
            </div>

            {/* Quick Call Action (Only when real phone number exists) */}
            {customerPhone && (
              <a
                href={`tel:${customerPhone}`}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs rounded-2xl shadow-lg flex items-center gap-2 transition"
              >
                <FiPhone className="w-4 h-4" />
                <span>Call Customer</span>
              </a>
            )}
          </div>
        </div>

        {/* 2. Delivery Address & Maps Launch Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-lg space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <FiMapPin className="text-rose-400" />
              <span>Delivery Address</span>
            </h2>
            {order.shippingAddress?.latitude && order.shippingAddress?.longitude ? (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                GPS Verified
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-800 text-slate-400">
                Manual Address
              </span>
            )}
          </div>

          <div className="space-y-1 text-xs text-slate-300 leading-relaxed">
            <p className="font-bold text-white text-sm">
              {order.shippingAddress?.addressLine}
            </p>
            <p className="text-slate-400">
              {order.shippingAddress?.areaLandmark}
            </p>
            <p className="text-slate-400">
              {order.shippingAddress?.city}, Bihar — <strong className="text-white font-mono">{order.shippingAddress?.pincode}</strong>
            </p>
          </div>

          {/* Open in Map App Button */}
          {getMapsUrl() && (
            <a
              href={getMapsUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-slate-100 font-extrabold rounded-2xl text-xs transition flex items-center justify-center gap-2 border border-slate-700 shadow-md"
            >
              <FiNavigation className="w-4 h-4 text-amber-400" />
              <span>Open in Google Maps / Navigation</span>
              <FiExternalLink className="w-3.5 h-3.5 text-slate-500" />
            </a>
          )}
        </div>

        {/* 3. Payment & Operational Collection Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-lg space-y-3">
          <h2 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <FiCreditCard className="text-emerald-400" />
            <span>Bill & Payment Details</span>
          </h2>

          <div className="flex items-center justify-between p-3.5 bg-slate-950/70 border border-slate-800 rounded-2xl">
            <div>
              <p className="text-xs font-bold text-slate-400">Payment Method</p>
              <p className="text-sm font-black text-white mt-0.5">{order.paymentMethod}</p>
            </div>
            <div className="text-right">
              <p className="text-xs font-bold text-slate-400">Collection Status</p>
              <span
                className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold mt-0.5 ${
                  order.paymentStatus === 'Paid'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                }`}
              >
                {order.paymentStatus}
              </span>
            </div>
          </div>

          {order.paymentMethod === 'COD' && order.paymentStatus === 'Pending' ? (
            <div className="p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-xs text-amber-300 flex items-center justify-between">
              <span className="font-bold">Cash to Collect on Delivery:</span>
              <span className="text-base font-black font-mono">₹{order.totalAmount}</span>
            </div>
          ) : (
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl text-xs text-emerald-300 flex items-center justify-between">
              <span className="font-bold">Prepaid Order (No Cash to Collect):</span>
              <span className="text-sm font-black font-mono">₹{order.totalAmount} (PAID)</span>
            </div>
          )}
        </div>

        {/* 4. Ordered Items Breakdown */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-lg space-y-3">
          <h2 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <FiPackage className="text-blue-400" />
            <span>Items to Deliver ({order.orderItems?.length || 0})</span>
          </h2>

          <div className="divide-y divide-slate-800/80 text-xs">
            {order.orderItems?.map((item, idx) => (
              <div key={idx} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={item.image || 'https://via.placeholder.com/60'}
                    alt={item.name}
                    className="w-10 h-10 object-cover rounded-xl border border-slate-800 bg-slate-950 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="font-bold text-white truncate">{item.name}</p>
                    <p className="text-[11px] text-slate-400 font-medium">
                      Qty: <span className="font-bold text-amber-400">{item.quantity}</span> &bull; ₹{item.price} each
                    </p>
                  </div>
                </div>
                <span className="font-mono font-bold text-slate-200 shrink-0">
                  ₹{item.price * item.quantity}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 5. Delivery Status Progression Actions */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-lg space-y-4">
          <h2 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <FiTruck className="text-amber-400" />
            <span>Delivery Action</span>
          </h2>

          {isDelivered ? (
            <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl text-center space-y-1">
              <FiCheckCircle className="w-8 h-8 text-emerald-400 mx-auto" />
              <p className="font-black text-sm text-emerald-300">Delivered Successfully</p>
              <p className="text-[11px] text-slate-400">
                Delivered on {order.deliveredAt ? new Date(order.deliveredAt).toLocaleString() : 'recently'}.
              </p>
            </div>
          ) : isOutForDelivery ? (
            <div className="space-y-3">
              <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-xs text-amber-300 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping shrink-0" />
                <span className="font-bold">This order is currently Out for Delivery. Hand over to customer and confirm.</span>
              </div>

              <button
                type="button"
                onClick={() => setConfirmModal({ isOpen: true, targetStatus: 'Delivered' })}
                disabled={updating}
                className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-black rounded-2xl text-sm shadow-xl transition flex items-center justify-center gap-2"
              >
                <FiCheckCircle className="w-5 h-5" />
                <span>Mark as Delivered</span>
              </button>
            </div>
          ) : isAssignableProgress ? (
            <div className="space-y-3">
              <p className="text-xs text-slate-400">
                Pick up this package from the Golbigha store and click below to start delivery.
              </p>
              <button
                type="button"
                onClick={() => setConfirmModal({ isOpen: true, targetStatus: 'Out for Delivery' })}
                disabled={updating}
                className="w-full py-4 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-black rounded-2xl text-sm shadow-xl transition flex items-center justify-center gap-2"
              >
                <FiTruck className="w-5 h-5" />
                <span>Start Delivery (Out for Delivery)</span>
              </button>
            </div>
          ) : (
            <div className="p-3 bg-slate-950 border border-slate-800 rounded-2xl text-xs text-slate-400">
              No delivery action available for current status ({currentStatus}).
            </div>
          )}
        </div>
      </main>

      {/* Confirmation Modal */}
      {confirmModal.isOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center text-2xl mx-auto border border-amber-500/30">
              {confirmModal.targetStatus === 'Delivered' ? <FiCheckCircle /> : <FiTruck />}
            </div>

            <h3 className="text-base font-black text-white">
              Confirm Status: {confirmModal.targetStatus}?
            </h3>

            <p className="text-xs text-slate-400 leading-relaxed">
              {confirmModal.targetStatus === 'Delivered'
                ? `Confirm that Order #${order.orderId} was handed over to ${order.shippingAddress?.fullName || 'the customer'} ${
                    order.paymentMethod === 'COD' && order.paymentStatus === 'Pending'
                      ? `and ₹${order.totalAmount} cash was collected.`
                      : 'and verified.'
                  }`
                : `Confirm that you have picked up Order #${order.orderId} from the Golbigha store and are leaving for delivery.`}
            </p>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmModal({ isOpen: false, targetStatus: '' })}
                disabled={updating}
                className="w-1/2 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleStatusUpdate(confirmModal.targetStatus)}
                disabled={updating}
                className={`w-1/2 py-3 font-black rounded-xl text-xs transition flex items-center justify-center gap-1.5 ${
                  confirmModal.targetStatus === 'Delivered'
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                }`}
              >
                {updating ? (
                  <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                ) : (
                  <span>Confirm</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

