import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import SEO from '../components/SEO';
import OrderTrackingMap from '../components/OrderTrackingMap';
import { connectSocket, getSocket } from '../utils/socket';
import api from '../services/api';
import {
  FiArrowLeft,
  FiPackage,
  FiMapPin,
  FiCreditCard,
  FiTruck,
  FiXCircle,
  FiAlertTriangle,
  FiRefreshCw,
  FiPhone,
  FiHelpCircle,
  FiUser
} from 'react-icons/fi';

export default function OrderDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [payment, setPayment] = useState(null);
  const [agentLiveLocation, setAgentLiveLocation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelLoading, setCancelLoading] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    fetchOrderDetail();
  }, [id, user]);

  // Setup Real-Time Socket.io Listener for Live Agent Location
  useEffect(() => {
    if (!order) return;

    if (order.agentLastLocation && typeof order.agentLastLocation.lat === 'number') {
      setAgentLiveLocation(order.agentLastLocation);
    }

    const token = localStorage.getItem('token');
    let currentSocket = getSocket();

    const handleLocationUpdate = (data) => {
      if (!data) return;
      const matchesOrder = data.orderId === order._id || data.orderId === order.orderId;
      if (matchesOrder && data.location && typeof data.location.lat === 'number') {
        setAgentLiveLocation(data.location);
      }
    };

    const handleStatusUpdate = (data) => {
      if (!data) return;
      const matchesOrder = data.orderId === order._id || data.orderId === order.orderId;
      if (matchesOrder && data.status) {
        setOrder((prev) => (prev ? { ...prev, orderStatus: data.status } : prev));
      }
    };

    const attachListeners = (s) => {
      if (!s) return;
      s.on('delivery_location_update', handleLocationUpdate);
      s.on(`order_${order._id}_location`, handleLocationUpdate);
      s.on(`order_${order.orderId}_location`, handleLocationUpdate);
      s.on('order_status_update', handleStatusUpdate);
    };

    const detachListeners = (s) => {
      if (!s) return;
      s.off('delivery_location_update', handleLocationUpdate);
      s.off(`order_${order._id}_location`, handleLocationUpdate);
      s.off(`order_${order.orderId}_location`, handleLocationUpdate);
      s.off('order_status_update', handleStatusUpdate);
    };

    if (!currentSocket && token) {
      connectSocket(token, user?.role).then((s) => {
        if (s) {
          currentSocket = s;
          attachListeners(s);
        }
      });
    } else if (currentSocket) {
      attachListeners(currentSocket);
    }

    return () => {
      if (currentSocket) {
        detachListeners(currentSocket);
      }
    };
  }, [order?._id, order?.orderId]);

  const fetchOrderDetail = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get(`/orders/${id}`);
      if (res.data.success) {
        setOrder(res.data.order);
        setPayment(res.data.payment || null);
      }
    } catch (err) {
      console.error('Fetch order detail error:', err);
      setError(err.response?.data?.message || 'Failed to load order details');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmCancel = async () => {
    try {
      setCancelLoading(true);
      const res = await api.put(`/orders/${id}/cancel`, { reason: cancelReason });
      if (res.data.success) {
        setShowCancelModal(false);
        setCancelReason('');
        await fetchOrderDetail();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to cancel order');
    } finally {
      setCancelLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-10 space-y-4 animate-pulse">
        <div className="w-48 h-6 bg-gray-200 rounded-xl"></div>
        <div className="h-32 bg-white rounded-2xl border border-gray-100"></div>
        <div className="h-56 bg-white rounded-2xl border border-gray-100"></div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center space-y-4">
        <SEO title="Order Not Found - Gaya Jii Mart" noindex={true} />
        <div className="bg-white border border-gray-100 rounded-3xl p-10 shadow-xs space-y-4">
          <FiAlertTriangle className="w-12 h-12 text-rose-500 mx-auto" />
          <h2 className="text-lg font-bold text-gray-900">{error || 'Order not found'}</h2>
          <p className="text-xs text-gray-500">The requested order could not be found or access was restricted.</p>
          <Link
            to="/orders"
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md transition"
          >
            <FiArrowLeft /> Back to My Orders
          </Link>
        </div>
      </div>
    );
  }

  const isEligibleForCancel = ['Pending', 'Confirmed'].includes(order.orderStatus);

  const getStatusMessage = (status) => {
    switch (status) {
      case 'Pending': return 'Your order is pending confirmation.';
      case 'Confirmed': return 'Your order has been confirmed.';
      case 'Processing': return "We're preparing your order.";
      case 'Packed': return 'Your order has been packed.';
      case 'Shipped': return 'Your order is ready for delivery.';
      case 'Out for Delivery': return 'Your order is on the way.';
      case 'Delivered': return 'Your order has been delivered.';
      case 'Cancelled': return 'Your order was cancelled.';
      case 'Refunded': return 'Your order has been refunded.';
      default: return 'Status updating...';
    }
  };


  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <SEO title={`Order #${order.orderId} Tracking`} noindex={true} />

      {/* 1. TRACKING PAGE HEADER */}
      <div className="flex items-center justify-between gap-4 pb-2 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/orders')}
            className="p-2 rounded-xl text-gray-600 hover:bg-gray-100 transition"
            aria-label="Back to Orders"
          >
            <FiArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-lg sm:text-xl font-black text-gray-900 flex items-center gap-2">
              Order #{order.orderId}
              <span
                className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold tracking-wide uppercase ${
                  order.orderStatus === 'Delivered'
                    ? 'bg-emerald-100 text-emerald-800'
                    : order.orderStatus === 'Cancelled'
                    ? 'bg-rose-100 text-rose-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {order.orderStatus}
              </span>
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              Placed on {new Date(order.createdAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
            </p>
          </div>
        </div>
        
        {isEligibleForCancel && (
          <button
            onClick={() => setShowCancelModal(true)}
            className="px-3 py-1.5 bg-white hover:bg-rose-50 text-rose-600 font-bold text-xs rounded-lg border border-gray-200 hover:border-rose-200 transition flex items-center gap-1.5 shadow-sm"
          >
            Cancel
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
        
        {/* LEFT COLUMN: Map, Live Delivery Partner, Real-time Status */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* 2. MAIN INTERACTIVE LIVE MAP TRACKING AREA */}
          <div className="bg-white rounded-3xl border border-gray-100 p-2 shadow-xs">
            <OrderTrackingMap 
              customerLocation={order.shippingAddress}
              agentLocation={agentLiveLocation || order.agentLastLocation}
              orderStatus={order.orderStatus}
              assignedAgent={order.assignedAgent}
            />
          </div>

          {/* 3. DELIVERY STATUS MESSAGE */}
          <div className="bg-white rounded-3xl border border-gray-100 p-5 sm:p-6 shadow-xs flex flex-col gap-2">
            <h2 className="text-lg sm:text-xl font-black text-gray-900">
              {getStatusMessage(order.orderStatus)}
            </h2>
            {order.orderStatus === 'Delivered' && order.deliveredAt && (
              <p className="text-xs text-gray-500 font-medium">
                Delivered at {new Date(order.deliveredAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            )}
          </div>

          {/* 4. REAL DELIVERY PARTNER SECTION */}
          {order.orderStatus !== 'Cancelled' && (
            <div className="bg-white rounded-3xl border border-gray-100 p-5 shadow-xs flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-emerald-50 rounded-full flex items-center justify-center overflow-hidden border border-emerald-100 shrink-0">
                  <FiUser className="w-6 h-6 text-emerald-600" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-gray-900">
                    {order.assignedAgent?.name || 'Delivery Partner'}
                  </h3>
                  <p className="text-[11px] text-gray-500 mt-0.5">
                    {order.assignedAgent 
                      ? 'Assigned to deliver your order' 
                      : 'A partner from our Golbigha store will be assigned soon.'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {order.assignedAgent?.mobile ? (
                  <a 
                    href={`tel:${order.assignedAgent.mobile}`}
                    className="w-10 h-10 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center shadow-sm transition"
                    title={`Call ${order.assignedAgent.name}`}
                  >
                    <FiPhone className="w-4 h-4" />
                  </a>
                ) : (
                  <button 
                    disabled
                    className="w-10 h-10 rounded-full bg-gray-50 text-gray-300 flex items-center justify-center cursor-not-allowed"
                    title="Phone number unavailable"
                  >
                    <FiPhone className="w-4 h-4" />
                  </button>
                )}

                <Link
                  to="/contact"
                  className="w-10 h-10 rounded-full bg-gray-100 text-gray-700 flex items-center justify-center hover:bg-gray-200 transition"
                  title="Contact Support"
                >
                  <FiHelpCircle className="w-4 h-4" />
                </Link>
              </div>
            </div>
          )}

          {/* Courier Details (If external courier is used) */}
          {(order.courierName || order.trackingNumber) && (
            <div className="bg-emerald-50/60 rounded-3xl border border-emerald-100 p-5 shadow-xs">
              <h3 className="font-bold text-sm text-emerald-900 mb-2">Dispatch Details</h3>
              {order.courierName && <p className="text-xs text-emerald-800 mb-1">Courier: <strong>{order.courierName}</strong></p>}
              {order.trackingNumber && <p className="text-xs text-emerald-800">Tracking AWB: <strong className="font-mono">{order.trackingNumber}</strong></p>}
            </div>
          )}
          
        </div>


        {/* RIGHT COLUMN: Order Details (Stacked on mobile) */}
        <div className="space-y-6">
          
          {/* 7. ORDER DETAILS - ITEMS */}
          <div className="bg-white rounded-3xl border border-gray-100 p-5 shadow-xs space-y-4">
            <h3 className="text-sm font-extrabold text-gray-900 border-b border-gray-100 pb-3 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <FiPackage className="text-emerald-600" /> Ordered Items
              </span>
              <span className="text-[10px] text-gray-400 font-normal">({order.orderItems?.length})</span>
            </h3>
            
            <div className="divide-y divide-gray-50 space-y-3 max-h-64 overflow-y-auto pr-1">
              {order.orderItems?.map((item, idx) => (
                <div key={idx} className="pt-3 first:pt-0 flex items-start justify-between text-xs gap-3">
                  <div className="flex gap-3 min-w-0">
                    <img
                      src={item.image || 'https://via.placeholder.com/60'}
                      alt={item.name}
                      className="w-10 h-10 object-cover rounded-lg border border-gray-100 shrink-0"
                    />
                    <div className="min-w-0 pt-0.5">
                      <p className="font-bold text-gray-900 truncate leading-tight">{item.name}</p>
                      <p className="text-[10px] text-gray-500 mt-0.5">
                        ₹{item.price} x {item.quantity}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 pt-0.5">
                    <p className="font-extrabold text-gray-900">₹{item.price * item.quantity}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Payment Summary */}
          <div className="bg-white rounded-3xl border border-gray-100 p-5 shadow-xs space-y-3 text-xs">
            <h3 className="font-extrabold text-sm text-gray-900 border-b border-gray-100 pb-3 flex items-center gap-2">
              Bill Summary
            </h3>
            
            <div className="space-y-2 text-gray-600">
              <div className="flex justify-between">
                <span>Items Subtotal</span>
                <span className="font-semibold text-gray-900">₹{order.itemsPrice}</span>
              </div>
              <div className="flex justify-between">
                <span>Delivery Charge</span>
                <span>{order.deliveryCharge === 0 ? <strong className="text-emerald-600">FREE</strong> : `₹${order.deliveryCharge}`}</span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600 font-bold">
                  <span>Discount</span>
                  <span>-₹{order.discountAmount}</span>
                </div>
              )}
              <div className="pt-3 border-t border-gray-100 flex justify-between items-baseline font-extrabold text-sm text-gray-900">
                <span>Final Total</span>
                <span className="text-lg text-emerald-600">₹{order.totalAmount}</span>
              </div>
            </div>
          </div>

          {/* Shipping Snapshot */}
          <div className="bg-white rounded-3xl border border-gray-100 p-5 shadow-xs space-y-3 text-xs">
            <h3 className="font-extrabold text-sm text-gray-900 border-b border-gray-100 pb-3 flex items-center gap-2">
              <FiMapPin className="text-emerald-600" /> Delivery Address
            </h3>
            <div className="space-y-1 text-gray-600 leading-relaxed">
              <p className="font-bold text-sm text-gray-900">{order.shippingAddress?.fullName}</p>
              <p>{order.shippingAddress?.addressLine}, {order.shippingAddress?.areaLandmark}</p>
              <p>{order.shippingAddress?.city}, {order.shippingAddress?.state} - <strong className="text-gray-900">{order.shippingAddress?.pincode}</strong></p>
              <p className="font-semibold text-gray-800 pt-1">Phone: {order.shippingAddress?.phone}</p>
            </div>
          </div>

          {/* Gateway Info */}
          <div className="bg-white rounded-3xl border border-gray-100 p-5 shadow-xs space-y-3 text-xs">
            <h3 className="font-extrabold text-sm text-gray-900 border-b border-gray-100 pb-3 flex items-center gap-2">
              <FiCreditCard className="text-emerald-600" /> Payment Info
            </h3>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-gray-500">Method</span>
                <span className="font-extrabold text-gray-900">{order.paymentMethod}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500">Status</span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    order.paymentStatus === 'Paid'
                      ? 'bg-emerald-100 text-emerald-800'
                      : order.paymentStatus === 'Refunded'
                      ? 'bg-purple-100 text-purple-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {order.paymentStatus}
                </span>
              </div>
              {payment?.gatewayPaymentId && (
                <div className="flex justify-between items-center pt-2 border-t border-gray-50">
                  <span className="text-gray-500">Txn ID</span>
                  <span className="font-mono text-[10px] text-gray-800">{payment.gatewayPaymentId}</span>
                </div>
              )}
            </div>
          </div>

        </div>
      </div>

      {/* Cancel Order Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <FiAlertTriangle className="w-6 h-6 shrink-0" />
              <h3 className="text-base font-extrabold text-gray-900">Cancel Order #{order.orderId}</h3>
            </div>

            <p className="text-xs text-gray-600 leading-relaxed">
              Are you sure you want to cancel this order? Item quantities will be restored to inventory automatically.
            </p>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Reason for Cancellation (Optional)</label>
              <textarea
                rows="2"
                placeholder="E.g. Changed my mind / Placed order by mistake..."
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs focus:outline-none focus:border-rose-600"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowCancelModal(false)}
                className="w-1/2 py-2.5 border border-gray-300 rounded-xl font-bold text-xs text-gray-700 hover:bg-gray-50 transition"
              >
                Keep Order
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                disabled={cancelLoading}
                className="w-1/2 py-2.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white rounded-xl font-bold text-xs transition"
              >
                {cancelLoading ? 'Cancelling...' : 'Confirm Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
