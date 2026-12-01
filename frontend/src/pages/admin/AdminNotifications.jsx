import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import AdminStatCard from '../../components/admin/AdminStatCard';
import AdminLoadingState from '../../components/admin/AdminLoadingState';
import AdminErrorState from '../../components/admin/AdminErrorState';
import AdminEmptyState from '../../components/admin/AdminEmptyState';
import {
  FiBell,
  FiCheckCircle,
  FiSearch,
  FiFilter,
  FiRefreshCw,
  FiCheck,
  FiTrash2,
  FiExternalLink,
  FiChevronLeft,
  FiChevronRight,
  FiX,
  FiBox,
  FiCreditCard,
  FiStar,
  FiAlertTriangle,
  FiInfo,
  FiClock,
  FiShield
} from 'react-icons/fi';

const typeIconMap = {
  ORDER_CREATED: FiBox,
  ORDER_STATUS_CHANGED: FiBox,
  ORDER_CANCELLED: FiBox,
  PAYMENT_RECEIVED: FiCreditCard,
  REFUND_CREATED: FiCreditCard,
  LOW_STOCK: FiAlertTriangle,
  OUT_OF_STOCK: FiAlertTriangle,
  REVIEW_SUBMITTED: FiStar,
  REVIEW_APPROVED: FiStar,
  REVIEW_REJECTED: FiStar,
  SYSTEM: FiInfo
};

export default function AdminNotifications() {
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [summary, setSummary] = useState({
    totalCount: 0,
    unreadCount: 0,
    readCount: 0,
    criticalCount: 0
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 400);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  const fetchNotifications = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        search: debouncedSearch,
        status: statusFilter,
        type: typeFilter
      };

      const res = await api.get('/admin/notifications', { params });
      if (res.data.success) {
        setNotifications(res.data.notifications || []);
        if (res.data.summary) setSummary(res.data.summary);
        if (res.data.pagination) setPagination(res.data.pagination);
      }
    } catch (err) {
      console.error('Error fetching notifications:', err);
      setError(err.response?.data?.message || 'Failed to load notifications');
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, debouncedSearch, statusFilter, typeFilter]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= pagination.totalPages) {
      setPagination((prev) => ({ ...prev, page: newPage }));
    }
  };

  const handleToggleRead = async (notif) => {
    try {
      const endpoint = notif.isRead
        ? `/admin/notifications/${notif._id}/unread`
        : `/admin/notifications/${notif._id}/read`;
      const res = await api.patch(endpoint);
      if (res.data.success) {
        setNotifications((prev) =>
          prev.map((n) => (n._id === notif._id ? { ...n, isRead: !notif.isRead } : n))
        );
        setSummary((prev) => ({
          ...prev,
          unreadCount: notif.isRead ? prev.unreadCount + 1 : Math.max(0, prev.unreadCount - 1),
          readCount: notif.isRead ? Math.max(0, prev.readCount - 1) : prev.readCount + 1
        }));
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update notification state');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const res = await api.patch('/admin/notifications/read-all');
      if (res.data.success) {
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
        setSummary((prev) => ({
          ...prev,
          unreadCount: 0,
          readCount: prev.totalCount
        }));
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to mark all as read');
    }
  };

  const handleDelete = async (id) => {
    try {
      const res = await api.delete(`/admin/notifications/${id}`);
      if (res.data.success) {
        fetchNotifications();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete notification');
    }
  };

  if (loading && notifications.length === 0) {
    return <AdminLoadingState message="Loading Gaya Jii Mart admin notifications..." />;
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <AdminPageHeader
        title="Admin Notifications Center"
        description="Real-time system events, customer orders, payment status changes, low stock alerts, and customer review notifications."
      >
        <button
          onClick={handleMarkAllRead}
          className="inline-flex items-center gap-2 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-all shadow-2xs"
        >
          <FiCheckCircle className="w-4 h-4 text-amber-400" />
          <span>Mark All as Read</span>
        </button>
      </AdminPageHeader>

      {/* Summary Metrics Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <AdminStatCard
          label="Total Notifications"
          value={summary.totalCount}
          icon={FiBell}
          accent="amber"
          note="System event logs"
        />
        <AdminStatCard
          label="Unread Alerts"
          value={summary.unreadCount}
          icon={FiClock}
          accent="rose"
          note="Action required"
        />
        <AdminStatCard
          label="Read Notifications"
          value={summary.readCount}
          icon={FiCheckCircle}
          accent="emerald"
          note="Archived logs"
        />
        <AdminStatCard
          label="Critical / High Priority"
          value={summary.criticalCount}
          icon={FiAlertTriangle}
          accent="slate"
          note="High priority alerts"
        />
      </div>

      {/* Search & Filter Controls */}
      <div className="bg-white border border-gray-200 shadow-2xs rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          {/* Search Bar */}
          <div className="relative flex-1">
            <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPagination((p) => ({ ...p, page: 1 }));
              }}
              placeholder="Search notifications by title or message content..."
              className="w-full bg-slate-50 border border-gray-200 rounded-xl pl-10 pr-4 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-slate-900 focus:bg-white placeholder:text-gray-400 transition-colors"
            />
            {searchTerm && (
              <button
                onClick={() => {
                  setSearchTerm('');
                  setPagination((p) => ({ ...p, page: 1 }));
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-slate-900"
              >
                <FiX className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPagination((p) => ({ ...p, page: 1 }));
              }}
              className="bg-slate-50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:border-slate-900 focus:bg-white cursor-pointer"
            >
              <option value="all">All Read Status</option>
              <option value="unread">Unread Only</option>
              <option value="read">Read Only</option>
            </select>

            {/* Type Filter */}
            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPagination((p) => ({ ...p, page: 1 }));
              }}
              className="bg-slate-50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:border-slate-900 focus:bg-white cursor-pointer"
            >
              <option value="all">All Notification Types</option>
              <option value="ORDER_CREATED">Order Placement</option>
              <option value="ORDER_STATUS_CHANGED">Order Status</option>
              <option value="PAYMENT_RECEIVED">Payments & Refunds</option>
              <option value="LOW_STOCK">Stock & Inventory</option>
              <option value="REVIEW_SUBMITTED">Reviews & Ratings</option>
              <option value="SYSTEM">System Alerts</option>
            </select>

            {/* Refresh */}
            <button
              onClick={fetchNotifications}
              className="p-2.5 rounded-xl border border-gray-200 bg-slate-50 text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              title="Refresh notifications"
            >
              <FiRefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <AdminErrorState
          title="Error Loading Notifications"
          message={error}
          onRetry={fetchNotifications}
        />
      )}

      {/* Empty State */}
      {!error && !loading && notifications.length === 0 && (
        <AdminEmptyState
          title={statusFilter === 'unread' ? "You're All Caught Up!" : 'No Notifications Found'}
          message={
            statusFilter === 'unread'
              ? 'There are no unread admin notifications right now.'
              : debouncedSearch || typeFilter !== 'all'
              ? 'No notifications match your search query or filter selection.'
              : 'No system or order notifications have been recorded yet.'
          }
        />
      )}

      {/* Notifications List */}
      {!error && notifications.length > 0 && (
        <div className="space-y-3">
          {notifications.map((n) => {
            const IconComp = typeIconMap[n.type] || FiInfo;
            const isUnread = !n.isRead;
            const priorityStr = n.priority || 'NORMAL';

            return (
              <div
                key={n._id}
                className={`bg-white border rounded-2xl p-4 sm:p-5 transition-all space-y-3 shadow-2xs ${
                  isUnread
                    ? 'border-amber-300 bg-amber-50/40'
                    : 'border-gray-200 opacity-95'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 text-base ${
                        isUnread
                          ? 'bg-amber-500 text-slate-950 font-bold shadow-xs'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <IconComp />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="font-extrabold text-slate-900 text-sm">{n.title}</span>

                        {/* Priority Badge */}
                        {priorityStr === 'CRITICAL' && (
                          <span className="bg-rose-100 text-rose-800 text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase">
                            Critical
                          </span>
                        )}
                        {priorityStr === 'HIGH' && (
                          <span className="bg-amber-100 text-amber-800 text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase">
                            High
                          </span>
                        )}

                        {/* Type Badge */}
                        <span className="bg-slate-100 text-slate-600 text-[10px] font-mono px-2 py-0.5 rounded-md font-semibold">
                          {n.type}
                        </span>
                      </div>

                      <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-wrap">{n.message}</p>

                      <span className="text-[11px] text-slate-400 block mt-1.5 font-medium">
                        {new Date(n.createdAt).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </div>
                  </div>

                  {/* Top Action Buttons */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => handleToggleRead(n)}
                      className={`p-1.5 rounded-xl border text-xs font-bold transition-all ${
                        isUnread
                          ? 'bg-amber-100 border-amber-300 text-amber-900 hover:bg-amber-200'
                          : 'bg-slate-100 border-gray-200 text-slate-600 hover:text-slate-900'
                      }`}
                      title={isUnread ? 'Mark as read' : 'Mark as unread'}
                    >
                      <FiCheck className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(n._id)}
                      className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      title="Delete notification"
                    >
                      <FiTrash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Footer Entity Navigation Link */}
                {n.link && (
                  <div className="pt-2 border-t border-gray-100 flex items-center justify-end">
                    <button
                      onClick={() => {
                        if (!n.isRead) handleToggleRead(n);
                        navigate(n.link);
                      }}
                      className="text-xs font-bold text-slate-900 hover:text-emerald-700 flex items-center gap-1.5 transition-colors"
                    >
                      <span>Open Associated Module</span>
                      <FiExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white border border-gray-200 p-4 rounded-2xl shadow-2xs">
              <div className="text-xs text-slate-500 font-medium">
                Showing <span className="font-bold text-slate-900">{(pagination.page - 1) * pagination.limit + 1}</span> to{' '}
                <span className="font-bold text-slate-900">
                  {Math.min(pagination.page * pagination.limit, pagination.total)}
                </span>{' '}
                of <span className="font-bold text-slate-900">{pagination.total}</span> notifications
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handlePageChange(pagination.page - 1)}
                  disabled={pagination.page <= 1}
                  className="p-2 rounded-xl border border-gray-200 bg-slate-50 text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 transition-colors"
                >
                  <FiChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-bold text-slate-800 px-3">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <button
                  onClick={() => handlePageChange(pagination.page + 1)}
                  disabled={pagination.page >= pagination.totalPages}
                  className="p-2 rounded-xl border border-gray-200 bg-slate-50 text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 transition-colors"
                >
                  <FiChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
