import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import SEO from '../components/SEO';
import api from '../services/api';
import {
  FiBell,
  FiArrowLeft,
  FiCheckCircle,
  FiCheck,
  FiClock,
  FiPackage,
  FiCreditCard,
  FiRefreshCw,
  FiInfo,
  FiCheckSquare
} from 'react-icons/fi';

export default function NotificationsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'unread' | 'read'

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    fetchNotifications();
  }, [user, activeTab]);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/notifications?status=${activeTab}`);
      if (res.data.success) {
        setNotifications(res.data.notifications || []);
        setUnreadCount(res.data.unreadCount || 0);
      }
    } catch (err) {
      console.error('Fetch notifications error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (notificationId) => {
    try {
      const res = await api.patch(`/notifications/${notificationId}/read`);
      if (res.data.success) {
        fetchNotifications();
      }
    } catch (err) {
      console.error('Mark notification read error:', err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const res = await api.patch('/notifications/read-all');
      if (res.data.success) {
        fetchNotifications();
      }
    } catch (err) {
      console.error('Mark all read error:', err);
    }
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'ORDER_CREATED':
      case 'ORDER_STATUS_CHANGED':
        return <FiPackage className="w-5 h-5 text-emerald-600" />;
      case 'PAYMENT_RECEIVED':
        return <FiCreditCard className="w-5 h-5 text-purple-600" />;
      case 'REFUND_CREATED':
        return <FiRefreshCw className="w-5 h-5 text-amber-600" />;
      default:
        return <FiBell className="w-5 h-5 text-blue-600" />;
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <SEO title="Notifications - Gaya Jii Mart" noindex={true} />

      {/* Header Banner */}
      <div className="bg-white rounded-3xl border border-gray-100 p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="p-2 rounded-xl text-gray-600 hover:bg-gray-100 transition"
            aria-label="Go back"
          >
            <FiArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-gray-900 flex items-center gap-2">
              Notifications
              {unreadCount > 0 && (
                <span className="bg-emerald-600 text-white text-xs px-2.5 py-0.5 rounded-full font-bold">
                  {unreadCount} new
                </span>
              )}
            </h1>
            <p className="text-xs text-gray-500">Updates regarding your orders, payments, and account</p>
          </div>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllRead}
            className="px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-xs rounded-xl transition flex items-center gap-1.5 border border-emerald-200"
          >
            <FiCheckSquare /> Mark All as Read
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="bg-white rounded-2xl border border-gray-100 p-1.5 shadow-xs grid grid-cols-3 gap-2 text-xs font-bold">
        <button
          onClick={() => setActiveTab('all')}
          className={`py-2.5 rounded-xl transition ${
            activeTab === 'all'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-gray-600 hover:bg-gray-50'
          }`}
        >
          All Notifications
        </button>
        <button
          onClick={() => setActiveTab('unread')}
          className={`py-2.5 rounded-xl transition ${
            activeTab === 'unread'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-gray-600 hover:bg-gray-50'
          }`}
        >
          Unread
        </button>
        <button
          onClick={() => setActiveTab('read')}
          className={`py-2.5 rounded-xl transition ${
            activeTab === 'read'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-gray-600 hover:bg-gray-50'
          }`}
        >
          Read History
        </button>
      </div>

      {/* Notifications List */}
      <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-xs">
        {loading ? (
          <div className="py-12 text-center text-xs text-gray-400">Loading notifications...</div>
        ) : notifications.length === 0 ? (
          <div className="py-12 text-center space-y-3 max-w-xs mx-auto">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto text-gray-400">
              <FiBell className="w-8 h-8" />
            </div>
            <h3 className="text-base font-bold text-gray-900">No Notifications</h3>
            <p className="text-xs text-gray-500">
              {activeTab === 'unread' ? 'You have read all your notifications.' : 'You have no recent notifications.'}
            </p>
          </div>
        ) : (
          <div className="space-y-3 divide-y divide-gray-100">
            {notifications.map((n) => (
              <div
                key={n._id}
                className={`pt-3 first:pt-0 p-4 rounded-2xl transition flex items-start justify-between gap-4 ${
                  !n.isRead ? 'bg-emerald-50/50 border border-emerald-100' : 'bg-white hover:bg-gray-50/70'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="p-2.5 rounded-xl bg-white border border-gray-200 shadow-2xs shrink-0 mt-0.5">
                    {getNotificationIcon(n.type)}
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-extrabold text-xs text-gray-900">{n.title}</h4>
                      {!n.isRead && (
                        <span className="w-2 h-2 rounded-full bg-emerald-600 inline-block shrink-0"></span>
                      )}
                    </div>
                    <p className="text-xs text-gray-600 leading-relaxed">{n.message}</p>
                    <span className="text-[10px] text-gray-400 block pt-0.5">
                      {new Date(n.createdAt).toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-2 shrink-0 text-xs">
                  {n.link && (
                    <Link
                      to={n.link}
                      className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] rounded-lg shadow-2xs transition"
                    >
                      View
                    </Link>
                  )}
                  {!n.isRead && (
                    <button
                      onClick={() => handleMarkAsRead(n._id)}
                      className="text-emerald-700 hover:text-emerald-900 font-bold text-[11px] flex items-center gap-0.5"
                    >
                      <FiCheck className="w-3.5 h-3.5" /> Mark read
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
