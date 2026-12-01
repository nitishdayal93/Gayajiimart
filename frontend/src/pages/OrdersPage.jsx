import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import SEO from '../components/SEO';
import OrderTimeline from '../components/OrderTimeline';
import api from '../services/api';
import { FiArrowLeft, FiShoppingBag, FiTruck, FiInbox, FiArrowRight } from 'react-icons/fi';

export default function OrdersPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('current'); // 'current' | 'past'
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    fetchOrders();
  }, [user]);

  const fetchOrders = async () => {
    try {
      const res = await api.get('/orders/my-orders');
      if (res.data.success) {
        setOrders(res.data.orders || []);
      }
    } catch (err) {
      console.error('Error fetching orders:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelOrder = async (orderId) => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    try {
      const res = await api.put(`/orders/${orderId}/cancel`);
      if (res.data.success) {
        alert('Order cancelled successfully!');
        fetchOrders();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error cancelling order');
    }
  };

  // Filter orders into current (Pending, Confirmed, Shipped, Processing) vs past (Delivered, Cancelled)
  const currentOrders = orders.filter((o) =>
    ['Pending', 'Confirmed', 'Processing', 'Out for Delivery', 'Shipped'].includes(o.orderStatus)
  );

  const pastOrders = orders.filter((o) =>
    ['Delivered', 'Cancelled', 'Returned'].includes(o.orderStatus)
  );

  const displayedOrders = activeTab === 'current' ? currentOrders : pastOrders;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <SEO title="My Orders - Gaya Jii Mart" noindex={true} />

      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-xs flex items-center gap-4">
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-xl text-gray-600 hover:bg-gray-100 transition"
          aria-label="Go back"
        >
          <FiArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-gray-900">My Orders</h1>
          <p className="text-xs text-gray-500">Track and manage your orders</p>
        </div>
      </div>

      {/* Tabs: Current Order | Past Orders */}
      <div className="bg-white rounded-2xl border border-gray-100 p-1.5 shadow-xs grid grid-cols-2 gap-2 text-xs sm:text-sm font-bold">
        <button
          onClick={() => setActiveTab('current')}
          className={`flex items-center justify-center gap-2 py-3 rounded-xl transition ${
            activeTab === 'current'
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs font-extrabold'
              : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
          }`}
        >
          <FiTruck className="w-4 h-4" />
          <span>Active Orders ({currentOrders.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('past')}
          className={`flex items-center justify-center gap-2 py-3 rounded-xl transition ${
            activeTab === 'past'
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs font-extrabold'
              : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
          }`}
        >
          <FiInbox className="w-4 h-4" />
          <span>Past Orders ({pastOrders.length})</span>
        </button>
      </div>

      {/* Content Section */}
      <div className="bg-white rounded-3xl border border-gray-100 p-6 sm:p-10 shadow-xs">
        {loading ? (
          <div className="py-12 text-center text-xs text-gray-400">Loading your orders...</div>
        ) : displayedOrders.length === 0 ? (
          <div className="py-12 text-center space-y-4 max-w-sm mx-auto">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto text-gray-400">
              <FiShoppingBag className="w-9 h-9" />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg font-black text-gray-900">No Orders Found</h2>
              <p className="text-xs text-gray-500 leading-relaxed">
                You haven't placed any orders in this tab. Start shopping to see your orders here.
              </p>
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md transition"
            >
              <span>Start Shopping</span>
              <FiArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            {displayedOrders.map((ord) => (
              <div
                key={ord._id}
                className="p-5 rounded-2xl border border-gray-200 hover:border-emerald-200 transition space-y-3"
              >
                <div className="flex flex-wrap justify-between items-center text-xs gap-2">
                  <div>
                    <span className="font-extrabold text-gray-900 text-sm">#{ord.orderId}</span>
                    <span className="text-gray-400 ml-2">
                      Placed on {new Date(ord.createdAt).toLocaleDateString()} • {ord.orderItems?.length || 0} {ord.orderItems?.length === 1 ? 'item' : 'items'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                        ord.orderStatus === 'Delivered'
                          ? 'bg-emerald-100 text-emerald-800'
                          : ord.orderStatus === 'Cancelled'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {ord.orderStatus}
                    </span>
                    <span className="font-extrabold text-gray-900 text-sm">₹{ord.totalAmount}</span>
                  </div>
                </div>

                <OrderTimeline status={ord.orderStatus} trackingHistory={ord.trackingHistory} />

                <div className="flex flex-wrap justify-between items-center pt-2 border-t border-gray-100 text-xs gap-2">
                  <span className="text-gray-500">
                    Payment:{' '}
                    <strong className="text-gray-800">
                      {ord.paymentMethod} ({ord.paymentStatus})
                    </strong>
                  </span>
                  <div className="flex items-center gap-2">
                    {['Pending', 'Confirmed'].includes(ord.orderStatus) && (
                      <button
                        onClick={() => handleCancelOrder(ord._id)}
                        className="px-3 py-1.5 bg-rose-50 text-rose-600 font-bold text-xs rounded-xl hover:bg-rose-100 border border-rose-200"
                      >
                        Cancel
                      </button>
                    )}
                    <Link
                      to={`/orders/${ord._id}`}
                      className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition"
                    >
                      View Order Details
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
