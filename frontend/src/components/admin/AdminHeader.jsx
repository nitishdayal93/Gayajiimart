import { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getRoleLabel } from '../../utils/adminPermissions';
import api from '../../services/api';
import { connectSocket, disconnectSocket } from '../../utils/socket.js';
import {
  FiMenu,
  FiLogOut,
  FiUser,
  FiBell,
  FiChevronRight,
  FiBox,
  FiCreditCard,
  FiStar,
  FiAlertTriangle,
  FiInfo
} from 'react-icons/fi';

const routeTitleMap = {
  '/admin/dashboard': 'Dashboard',
  '/admin/products': 'Products Catalog',
  '/admin/products/new': 'Add Product',
  '/admin/categories': 'Product Categories',
  '/admin/categories/new': 'Create Category',
  '/admin/orders': 'Customer Orders',
  '/admin/customers': 'Customers Management',
  '/admin/agents': 'Delivery Agents',
  '/admin/payments': 'Payments & Refunds',
  '/admin/notifications': 'Admin Notifications',
  '/admin/reports': 'Sales Reports',
  '/admin/settings': 'System Settings',
};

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

const AdminHeader = ({ setMobileOpen }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [unreadCount, setUnreadCount] = useState(0);
  const [recentNotifications, setRecentNotifications] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);

  const currentTitle = routeTitleMap[location.pathname] || 'Admin Console';

  useEffect(() => {
    let isMounted = true;
    
    // Fetch initial notifications
    fetchHeaderNotifications();

    // Close dropdown on outside click
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);

    let localSocket = null;
    if (user) {
      const token = localStorage.getItem('token') || document.cookie.replace(/(?:(?:^|.*;\s*)token\s*\=\s*([^;]*).*$)|^.*$/, "$1");
      connectSocket(token, user.role).then(s => {
        if (!isMounted || !s) return;
        localSocket = s;
        localSocket.off('notification', fetchHeaderNotifications);
        localSocket.on('notification', fetchHeaderNotifications);
      });
    } else {
      disconnectSocket();
    }

    return () => {
      isMounted = false;
      if (localSocket) {
        localSocket.off('notification', fetchHeaderNotifications);
      }
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [user]);

  const fetchHeaderNotifications = async () => {
    try {
      const res = await api.get('/admin/notifications', { params: { limit: 5 } });
      if (res.data.success) {
        setRecentNotifications(res.data.notifications || []);
        if (res.data.unreadCount !== undefined) {
          setUnreadCount(res.data.unreadCount);
        }
      }
    } catch (err) {
      console.error('Fetch header notifications error:', err);
    }
  };

  const handleNotificationClick = async (notif) => {
    try {
      if (!notif.isRead) {
        await api.patch(`/admin/notifications/${notif._id}/read`);
        setUnreadCount((prev) => Math.max(0, prev - 1));
        setRecentNotifications((prev) =>
          prev.map((n) => (n._id === notif._id ? { ...n, isRead: true } : n))
        );
      }
    } catch (err) {
      console.error('Mark read error:', err);
    } finally {
      setShowDropdown(false);
      if (notif.link) {
        navigate(notif.link);
      }
    }
  };

  const handleMarkAllReadHeader = async (e) => {
    e.stopPropagation();
    try {
      await api.patch('/admin/notifications/read-all');
      setUnreadCount(0);
      setRecentNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch (err) {
      console.error('Mark all read error:', err);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/admin/login', { replace: true });
    } catch (err) {
      console.error('Logout failed:', err);
      localStorage.removeItem('token');
      navigate('/admin/login', { replace: true });
    }
  };

  return (
    <header className="h-16 bg-white border-b border-[#E7B0DE]/40 sticky top-0 z-30 flex items-center justify-between px-4 sm:px-6 shadow-xs">
      {/* Left: Mobile Menu Toggle & Page Title */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => setMobileOpen(true)}
          className="p-2 rounded-xl text-[#400849] hover:bg-[#F8EEF6] lg:hidden"
          aria-label="Open Mobile Menu"
        >
          <FiMenu className="w-5 h-5" />
        </button>

        <div>
          <nav className="text-[11px] font-bold text-[#400849]/60 flex items-center gap-1.5 uppercase">
            <span>Admin</span>
            <span>/</span>
            <span className="text-[#400849] font-black">{currentTitle}</span>
          </nav>
        </div>
      </div>

      {/* Right: Notifications Bell, Admin Profile & Logout */}
      <div className="flex items-center gap-3 sm:gap-4">
        {/* Notification Bell Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setShowDropdown(!showDropdown)}
            className="relative p-2 rounded-xl text-[#400849] hover:text-[#FF5A0A] hover:bg-[#F8EEF6] transition-colors"
            aria-label="Admin Notifications"
          >
            <FiBell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#FF5A0A] text-white text-[10px] font-black flex items-center justify-center border-2 border-white shadow-xs">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {/* Notifications Dropdown Panel */}
          {showDropdown && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-[#E7B0DE] rounded-2xl shadow-xl z-50 overflow-hidden">
              <div className="p-3.5 bg-[#400849] text-white flex items-center justify-between border-b border-white/10">
                <div className="flex items-center gap-2">
                  <FiBell className="w-4 h-4 text-[#FF5A0A]" />
                  <span className="text-xs font-black uppercase tracking-wide">Notifications</span>
                  {unreadCount > 0 && (
                    <span className="bg-[#FF5A0A] text-white text-[10px] font-black px-1.5 py-0.5 rounded-full">
                      {unreadCount} new
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllReadHeader}
                    className="text-[11px] text-[#E7B0DE] hover:text-white font-bold hover:underline"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              {/* List items */}
              <div className="max-h-80 overflow-y-auto divide-y divide-[#E7B0DE]/20">
                {recentNotifications.length > 0 ? (
                  recentNotifications.map((n) => {
                    const IconComp = typeIconMap[n.type] || FiInfo;
                    return (
                      <div
                        key={n._id}
                        onClick={() => handleNotificationClick(n)}
                        className={`p-3.5 hover:bg-[#F8EEF6] cursor-pointer transition-colors flex items-start gap-3 ${
                          !n.isRead ? 'bg-[#F8EEF6]/60 font-semibold' : ''
                        }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                            !n.isRead ? 'bg-[#FF5A0A] text-white font-bold' : 'bg-gray-100 text-[#400849]'
                          }`}
                        >
                          <IconComp className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1 mb-0.5">
                            <span className="text-xs font-black text-[#400849] truncate">{n.title}</span>
                            {!n.isRead && (
                              <span className="w-2 h-2 rounded-full bg-[#FF5A0A] shrink-0" />
                            )}
                          </div>
                          <p className="text-[11px] text-[#400849]/80 line-clamp-2 leading-tight">{n.message}</p>
                          <span className="text-[10px] text-[#400849]/50 block mt-1">
                            {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="p-6 text-center text-xs text-[#400849]/50">
                    No recent notifications yet.
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="p-2.5 bg-[#F8EEF6] border-t border-[#E7B0DE]/30 text-center">
                <button
                  onClick={() => {
                    setShowDropdown(false);
                    navigate('/admin/notifications');
                  }}
                  className="text-xs font-black text-[#400849] hover:text-[#FF5A0A] flex items-center justify-center gap-1 w-full py-1"
                >
                  <span>View All Admin Notifications</span>
                  <FiChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* User profile */}
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-[#F8EEF6] border border-[#E7B0DE] rounded-xl">
          <div className="w-6 h-6 rounded-full bg-[#400849] text-[#E7B0DE] flex items-center justify-center text-xs font-bold">
            <FiUser className="w-3.5 h-3.5" />
          </div>
          <div className="text-left">
            <p className="text-xs font-bold text-[#400849] leading-tight">{user?.name || 'Admin User'}</p>
            <p className="text-[10px] text-[#400849]/70 font-semibold leading-tight">{getRoleLabel(user?.role)}</p>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="flex items-center gap-1.5 px-3 py-2 bg-[#F8EEF6] hover:bg-rose-50 text-rose-600 font-bold text-xs rounded-xl border border-[#E7B0DE] hover:border-rose-300 transition-all"
          title="Sign out of Admin Console"
        >
          <FiLogOut className="w-3.5 h-3.5" />
          <span className="hidden xs:inline">Logout</span>
        </button>
      </div>
    </header>
  );
};

export default AdminHeader;