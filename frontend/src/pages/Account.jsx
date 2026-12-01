import { useEffect, useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import SEO from '../components/SEO';
import OrderTimeline from '../components/OrderTimeline';
import api from '../services/api';
import {
  FiUser,
  FiPackage,
  FiMapPin,
  FiBell,
  FiLock,
  FiLogOut,
  FiShield,
  FiHeart,
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiCheck,
  FiAlertTriangle,
  FiCheckCircle,
  FiArrowRight,
  FiCheckSquare
} from 'react-icons/fi';

const EMAIL_REGEX = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;

const Account = () => {
  const { user, logout, checkAuth } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const queryTab = new URLSearchParams(location.search).get('tab');
  const [activeTab, setActiveTab] = useState(queryTab || 'orders'); // orders, addresses, profile, security, notifications, wishlist

  const [orders, setOrders] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  // Profile Form State
  const [profileData, setProfileData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    mobile: user?.mobile || ''
  });
  const [profileMsg, setProfileMsg] = useState('');
  const [profileError, setProfileError] = useState('');
  const [profileLoading, setProfileLoading] = useState(false);

  // Security / Password Form State
  const [passData, setPassData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: ''
  });
  const [passMsg, setPassMsg] = useState('');
  const [passError, setPassError] = useState('');
  const [passLoading, setPassLoading] = useState(false);

  // Address Modal State
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [addrError, setAddrError] = useState('');
  const [addrSuccess, setAddrSuccess] = useState('');
  const [locationLoading, setLocationLoading] = useState(false);
  
  const [addrForm, setAddrForm] = useState({
    fullName: user?.name || '',
    phone: user?.mobile || '',
    pincode: '823001',
    addressLine: '',
    areaLandmark: '',
    city: 'Gaya',
    district: 'Gaya',
    state: 'Bihar',
    addressType: 'HOME',
    isDefault: false,
    latitude: '',
    longitude: ''
  });

  useEffect(() => {
    if (queryTab) {
      setActiveTab(queryTab);
    }
  }, [queryTab]);

  useEffect(() => {
    if (user) {
      setProfileData({
        name: user.name || '',
        email: user.email || '',
        mobile: user.mobile || ''
      });
      fetchOrders();
      fetchAddresses();
      fetchNotifications();
    }
  }, [user]);

  const fetchOrders = async () => {
    try {
      const res = await api.get('/orders/my-orders');
      if (res.data.success) {
        setOrders(res.data.orders || []);
      }
    } catch (err) {
      console.error('Fetch orders error:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAddresses = async () => {
    try {
      const res = await api.get('/addresses');
      if (res.data.success) {
        setAddresses(res.data.addresses || []);
      }
    } catch (err) {
      console.error('Fetch addresses error:', err);
    }
  };

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/notifications');
      if (res.data.success) {
        setNotifications(res.data.notifications || []);
      }
    } catch (err) {
      console.error('Fetch notifications error:', err);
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

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setProfileMsg('');
    setProfileError('');

    if (!profileData.name || profileData.name.trim() === '') {
      return setProfileError('Full name is required');
    }

    if (!profileData.email || !EMAIL_REGEX.test(profileData.email.trim())) {
      return setProfileError('Please enter a valid email address');
    }

    if (!profileData.mobile || !INDIAN_MOBILE_REGEX.test(profileData.mobile.trim())) {
      return setProfileError('Please enter a valid 10-digit Indian mobile number');
    }

    try {
      setProfileLoading(true);
      const res = await api.put('/auth/profile', {
        name: profileData.name.trim(),
        email: profileData.email.trim().toLowerCase(),
        mobile: profileData.mobile.trim()
      });

      if (res.data.success) {
        setProfileMsg('Profile updated successfully!');
        if (checkAuth) await checkAuth();
      }
    } catch (err) {
      setProfileError(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setProfileLoading(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPassMsg('');
    setPassError('');

    if (!passData.currentPassword) {
      return setPassError('Current password is required');
    }

    if (!passData.newPassword || passData.newPassword.length < 8) {
      return setPassError('New password must be at least 8 characters long');
    }

    if (passData.newPassword !== passData.confirmNewPassword) {
      return setPassError('New passwords do not match');
    }

    try {
      setPassLoading(true);
      const res = await api.put('/auth/change-password', {
        currentPassword: passData.currentPassword,
        newPassword: passData.newPassword,
        confirmNewPassword: passData.confirmNewPassword
      });

      if (res.data.success) {
        setPassMsg('Password changed successfully!');
        setPassData({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
      }
    } catch (err) {
      setPassError(err.response?.data?.message || 'Failed to change password');
    } finally {
      setPassLoading(false);
    }
  };

  const handleMarkNotificationRead = async (notifId) => {
    try {
      const res = await api.patch(`/notifications/${notifId}/read`);
      if (res.data.success) {
        fetchNotifications();
      }
    } catch (err) {
      console.error('Mark read error:', err);
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    try {
      const res = await api.patch('/notifications/read-all');
      if (res.data.success) {
        fetchNotifications();
      }
    } catch (err) {
      console.error('Mark all read error:', err);
    }
  };

  // Address Modal Helpers
  const openNewAddressModal = () => {
    setEditingAddressId(null);
    setAddrError('');
    setAddrSuccess('');
    setAddrForm({
      fullName: user?.name || '',
      phone: user?.mobile || '',
      pincode: '823001',
      addressLine: '',
      areaLandmark: '',
      city: 'Gaya',
      district: 'Gaya',
      state: 'Bihar',
      addressType: 'HOME',
      isDefault: addresses.length === 0,
      latitude: '',
      longitude: ''
    });
    setShowAddressModal(true);
  };

  const openEditAddressModal = (addr) => {
    setEditingAddressId(addr._id);
    setAddrError('');
    setAddrSuccess('');
    setAddrForm({
      fullName: addr.fullName,
      phone: addr.phone,
      pincode: addr.pincode,
      addressLine: addr.addressLine,
      areaLandmark: addr.areaLandmark,
      city: addr.city || 'Gaya',
      district: addr.district || 'Gaya',
      state: addr.state || 'Bihar',
      addressType: addr.addressType || 'HOME',
      isDefault: addr.isDefault || false,
      latitude: addr.latitude || '',
      longitude: addr.longitude || ''
    });
    setShowAddressModal(true);
  };

  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation) {
      setAddrError('Location services are not supported by this browser.');
      return;
    }

    setLocationLoading(true);
    setAddrError('');
    setAddrSuccess('');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        
        if (typeof lat === 'number' && typeof lng === 'number' && !isNaN(lat) && !isNaN(lng) && isFinite(lat) && isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
          setAddrForm((prev) => ({
            ...prev,
            latitude: lat,
            longitude: lng
          }));
          setAddrSuccess('Location detected successfully.');
        } else {
          setAddrError('Unable to detect your location. Please try again or enter your address manually.');
        }
        setLocationLoading(false);
      },
      (error) => {
        setLocationLoading(false);
        switch (error.code) {
          case error.PERMISSION_DENIED:
            setAddrError('Location permission was denied. Please allow location access or enter your address manually.');
            break;
          case error.POSITION_UNAVAILABLE:
            setAddrError('Unable to detect your location. Please try again or enter your address manually.');
            break;
          case error.TIMEOUT:
            setAddrError('Location request timed out. Please try again.');
            break;
          default:
            setAddrError('Unable to detect your location. Please try again or enter your address manually.');
            break;
        }
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    setAddrError('');
    setAddrSuccess('');

    if (!/^[6-9]\d{9}$/.test(String(addrForm.phone).trim())) {
      return setAddrError('Please enter a valid 10-digit Indian mobile number');
    }

    if (!/^\d{6}$/.test(String(addrForm.pincode).trim())) {
      return setAddrError('Please enter a valid 6-digit PIN code');
    }

    try {
      if (editingAddressId) {
        const res = await api.put(`/addresses/${editingAddressId}`, addrForm);
        if (res.data.success) {
          await fetchAddresses();
          setShowAddressModal(false);
        }
      } else {
        const res = await api.post('/addresses', addrForm);
        if (res.data.success) {
          await fetchAddresses();
          setShowAddressModal(false);
        }
      }
    } catch (err) {
      setAddrError(err.response?.data?.message || 'Error saving address');
    }
  };

  const handleDeleteAddress = async (addrId) => {
    if (!window.confirm('Delete this saved address?')) return;
    try {
      const res = await api.delete(`/addresses/${addrId}`);
      if (res.data.success) {
        await fetchAddresses();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error deleting address');
    }
  };

  const handleSetDefaultAddress = async (addrId) => {
    try {
      const res = await api.patch(`/addresses/${addrId}/default`);
      if (res.data.success) {
        await fetchAddresses();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error setting default address');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  if (!user) return null;

  const isAdminRole = ['admin', 'SUPER_ADMIN', 'ADMIN', 'PRODUCT_MANAGER', 'ORDER_MANAGER'].includes(user?.role);
  const unreadNotifsCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <SEO title="My Account - Gaya Jii Mart" noindex={true} />

      {/* Account Header */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-100 shadow-xs mb-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-600 text-white font-black text-2xl flex items-center justify-center shadow-md">
            {user.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900">{user.name}</h1>
            <p className="text-xs text-gray-500 mt-0.5">{user.email} | {user.mobile}</p>
          </div>
        </div>

        <div className="flex gap-2">
          {isAdminRole && (
            <Link
              to="/admin/dashboard"
              className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-gray-950 font-bold text-xs rounded-xl shadow-xs flex items-center gap-1.5"
            >
              <FiShield /> Admin Portal
            </Link>
          )}
          <button
            onClick={handleLogout}
            className="px-4 py-2 bg-rose-50 text-rose-600 font-bold text-xs rounded-xl hover:bg-rose-100 border border-rose-200 transition"
          >
            Logout
          </button>
        </div>
      </div>

      {/* Sidebar + Main Tab View */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* Navigation Tabs */}
        <aside className="space-y-1 bg-white p-3 rounded-3xl border border-gray-100 shadow-2xs h-fit text-xs font-bold">
          <button
            onClick={() => setActiveTab('orders')}
            className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl transition ${
              activeTab === 'orders' ? 'bg-emerald-600 text-white shadow-xs' : 'text-gray-700 hover:bg-gray-50'
            }`}
          >
            <span className="flex items-center gap-3">
              <FiPackage className="w-4 h-4" /> My Orders
            </span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] ${activeTab === 'orders' ? 'bg-emerald-700 text-white' : 'bg-gray-100 text-gray-700'}`}>
              {orders.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('addresses')}
            className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl transition ${
              activeTab === 'addresses' ? 'bg-emerald-600 text-white shadow-xs' : 'text-gray-700 hover:bg-gray-50'
            }`}
          >
            <span className="flex items-center gap-3">
              <FiMapPin className="w-4 h-4" /> Delivery Addresses
            </span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] ${activeTab === 'addresses' ? 'bg-emerald-700 text-white' : 'bg-gray-100 text-gray-700'}`}>
              {addresses.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('notifications')}
            className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl transition ${
              activeTab === 'notifications' ? 'bg-emerald-600 text-white shadow-xs' : 'text-gray-700 hover:bg-gray-50'
            }`}
          >
            <span className="flex items-center gap-3">
              <FiBell className="w-4 h-4" /> Notifications
            </span>
            {unreadNotifsCount > 0 ? (
              <span className="bg-amber-500 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                {unreadNotifsCount} new
              </span>
            ) : (
              <span className={`px-2 py-0.5 rounded-full text-[10px] ${activeTab === 'notifications' ? 'bg-emerald-700 text-white' : 'bg-gray-100 text-gray-700'}`}>
                {notifications.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('wishlist')}
            className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl transition ${
              activeTab === 'wishlist' ? 'bg-emerald-600 text-white shadow-xs' : 'text-gray-700 hover:bg-gray-50'
            }`}
          >
            <span className="flex items-center gap-3">
              <FiHeart className="w-4 h-4" /> Wishlist
            </span>
            <FiArrowRight className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => setActiveTab('profile')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition ${
              activeTab === 'profile' ? 'bg-emerald-600 text-white shadow-xs' : 'text-gray-700 hover:bg-gray-50'
            }`}
          >
            <FiUser className="w-4 h-4" /> Edit Profile
          </button>

          <button
            onClick={() => setActiveTab('security')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition ${
              activeTab === 'security' ? 'bg-emerald-600 text-white shadow-xs' : 'text-gray-700 hover:bg-gray-50'
            }`}
          >
            <FiLock className="w-4 h-4" /> Change Password
          </button>
        </aside>

        {/* Content Box */}
        <main className="lg:col-span-3">
          
          {/* ORDERS TAB */}
          {activeTab === 'orders' && (
            <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-xs space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-lg font-extrabold text-gray-900">Recent Order History</h2>
                <Link to="/orders" className="text-xs font-bold text-emerald-600 hover:underline flex items-center gap-1">
                  View Full Orders Page <FiArrowRight />
                </Link>
              </div>

              {orders.length === 0 ? (
                <div className="text-center py-12 space-y-3">
                  <FiPackage className="w-12 h-12 text-gray-300 mx-auto" />
                  <p className="text-xs text-gray-500">You haven't placed any orders yet.</p>
                  <Link
                    to="/shop"
                    className="inline-flex items-center gap-2 px-6 py-2.5 bg-emerald-600 text-white font-bold text-xs rounded-xl shadow-md transition"
                  >
                    Start Shopping
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.slice(0, 5).map((ord) => (
                    <div key={ord._id} className="p-5 rounded-2xl border border-gray-200 hover:border-emerald-200 transition space-y-3">
                      <div className="flex flex-wrap justify-between items-center text-xs gap-2">
                        <div>
                          <span className="font-extrabold text-gray-900 text-sm">#{ord.orderId}</span>
                          <span className="text-gray-400 ml-2">Placed on {new Date(ord.createdAt).toLocaleDateString()}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                            ord.orderStatus === 'Delivered' ? 'bg-emerald-100 text-emerald-800' :
                            ord.orderStatus === 'Cancelled' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {ord.orderStatus}
                          </span>
                          <span className="font-extrabold text-gray-900">₹{ord.totalAmount}</span>
                        </div>
                      </div>

                      {/* Timeline */}
                      <OrderTimeline status={ord.orderStatus} trackingHistory={ord.trackingHistory} />

                      <div className="flex flex-wrap justify-between items-center pt-2 border-t border-gray-100 text-xs gap-2">
                        <span className="text-gray-500">Payment: <strong className="text-gray-800">{ord.paymentMethod} ({ord.paymentStatus})</strong></span>
                        <div className="flex items-center gap-2">
                          {['Pending', 'Confirmed'].includes(ord.orderStatus) && (
                            <button
                              onClick={() => handleCancelOrder(ord._id)}
                              className="px-3 py-1 bg-rose-50 text-rose-600 font-bold rounded-lg hover:bg-rose-100 border border-rose-200"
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
          )}

          {/* ADDRESSES TAB */}
          {activeTab === 'addresses' && (
            <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-xs space-y-4">
              <div className="flex justify-between items-center border-b border-gray-100 pb-3">
                <h2 className="text-lg font-extrabold text-gray-900">Saved Delivery Addresses</h2>
                <button
                  onClick={openNewAddressModal}
                  className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold rounded-xl transition flex items-center gap-1 border border-emerald-200"
                >
                  <FiPlus /> Add New Address
                </button>
              </div>

              {addresses.length === 0 ? (
                <div className="p-8 text-center bg-gray-50 rounded-2xl border border-gray-200 space-y-2">
                  <FiMapPin className="w-8 h-8 text-gray-300 mx-auto" />
                  <p className="text-xs text-gray-500 font-bold">No saved delivery addresses found.</p>
                  <button
                    onClick={openNewAddressModal}
                    className="mt-2 px-4 py-2 bg-emerald-600 text-white font-bold text-xs rounded-xl shadow-xs"
                  >
                    Add Address Now
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {addresses.map((a) => (
                    <div key={a._id} className="p-4 rounded-2xl border border-gray-200 text-xs space-y-3 flex flex-col justify-between hover:border-emerald-200 transition">
                      <div>
                        <div className="flex justify-between font-bold text-gray-900 items-start">
                          <span className="text-sm font-extrabold">{a.fullName}</span>
                          <div className="flex items-center gap-1">
                            {a.isDefault && (
                              <span className="bg-emerald-600 text-white px-2 py-0.5 rounded-full text-[10px] font-bold">Default</span>
                            )}
                            <span className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded text-[10px]">{a.addressType}</span>
                          </div>
                        </div>
                        <p className="text-gray-600 mt-2 leading-relaxed">{a.addressLine}, {a.areaLandmark}</p>
                        <p className="text-gray-600">{a.city}, {a.district || 'Gaya'}, {a.state} - <strong className="text-gray-900 font-bold">{a.pincode}</strong></p>
                        <p className="font-semibold text-gray-800 pt-1">Phone: {a.phone}</p>
                      </div>

                      <div className="pt-2 border-t border-gray-100 flex justify-between items-center text-[11px]">
                        {!a.isDefault ? (
                          <button
                            onClick={() => handleSetDefaultAddress(a._id)}
                            className="text-gray-500 hover:text-emerald-700 font-semibold"
                          >
                            Set Default
                          </button>
                        ) : (
                          <span className="text-emerald-700 font-bold flex items-center gap-0.5">
                            <FiCheck className="w-3 h-3" /> Selected Default
                          </span>
                        )}
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => openEditAddressModal(a)}
                            className="text-emerald-600 hover:text-emerald-800 font-bold flex items-center gap-0.5"
                          >
                            <FiEdit2 className="w-3 h-3" /> Edit
                          </button>
                          <button
                            onClick={() => handleDeleteAddress(a._id)}
                            className="text-rose-500 hover:text-rose-700 font-bold flex items-center gap-0.5"
                          >
                            <FiTrash2 className="w-3 h-3" /> Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* NOTIFICATIONS TAB */}
          {activeTab === 'notifications' && (
            <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-xs space-y-4">
              <div className="flex justify-between items-center border-b border-gray-100 pb-3">
                <h2 className="text-lg font-extrabold text-gray-900 flex items-center gap-2">
                  Notification Center
                  {unreadNotifsCount > 0 && (
                    <span className="bg-emerald-600 text-white text-xs px-2.5 py-0.5 rounded-full font-bold">
                      {unreadNotifsCount} new
                    </span>
                  )}
                </h2>
                {unreadNotifsCount > 0 && (
                  <button
                    onClick={handleMarkAllNotificationsRead}
                    className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold rounded-xl transition flex items-center gap-1 border border-emerald-200"
                  >
                    <FiCheckSquare /> Mark All Read
                  </button>
                )}
              </div>

              {notifications.length === 0 ? (
                <div className="py-12 text-center text-xs text-gray-400 space-y-2">
                  <FiBell className="w-8 h-8 text-gray-300 mx-auto" />
                  <p>No notifications available.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {notifications.map((n) => (
                    <div
                      key={n._id}
                      className={`p-4 rounded-2xl border transition flex items-start justify-between gap-4 text-xs ${
                        !n.isRead ? 'bg-emerald-50/50 border-emerald-200' : 'bg-gray-50/60 border-gray-100'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-gray-900">{n.title}</h4>
                          {!n.isRead && (
                            <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
                          )}
                        </div>
                        <p className="text-gray-600 leading-relaxed">{n.message}</p>
                        <span className="text-[10px] text-gray-400 mt-1 block">
                          {new Date(n.createdAt).toLocaleString()}
                        </span>
                      </div>

                      <div className="flex flex-col items-end gap-2 shrink-0">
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
                            onClick={() => handleMarkNotificationRead(n._id)}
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
          )}

          {/* WISHLIST TAB */}
          {activeTab === 'wishlist' && (
            <div className="bg-white rounded-3xl border border-gray-100 p-8 shadow-xs text-center space-y-4">
              <FiHeart className="w-12 h-12 text-rose-500 mx-auto" />
              <h2 className="text-lg font-extrabold text-gray-900">Your Saved Wishlist</h2>
              <p className="text-xs text-gray-500 max-w-sm mx-auto">
                View your saved products and move them to cart anytime.
              </p>
              <Link
                to="/wishlist"
                className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md transition"
              >
                Go to Wishlist Page <FiArrowRight />
              </Link>
            </div>
          )}

          {/* PROFILE EDIT TAB */}
          {activeTab === 'profile' && (
            <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-xs max-w-lg space-y-5">
              <h2 className="text-lg font-extrabold text-gray-900 border-b border-gray-100 pb-3">Edit Profile Information</h2>
              
              {profileMsg && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-800 flex items-center gap-2">
                  <FiCheckCircle className="text-emerald-600 w-4 h-4 shrink-0" /> {profileMsg}
                </div>
              )}

              {profileError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-bold text-rose-800 flex items-center gap-2">
                  <FiAlertTriangle className="text-rose-600 w-4 h-4 shrink-0" /> {profileError}
                </div>
              )}

              <form onSubmit={handleUpdateProfile} className="space-y-4 text-xs">
                <div>
                  <label className="font-bold block mb-1 text-gray-700">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={profileData.name}
                    onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1 text-gray-700">Mobile Number (10 Digits) *</label>
                  <input
                    type="text"
                    required
                    value={profileData.mobile}
                    onChange={(e) => setProfileData({ ...profileData, mobile: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1 text-gray-700">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={profileData.email}
                    onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <button
                  type="submit"
                  disabled={profileLoading}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold rounded-xl shadow-md transition"
                >
                  {profileLoading ? 'Saving Profile...' : 'Save Profile Changes'}
                </button>
              </form>
            </div>
          )}

          {/* SECURITY TAB */}
          {activeTab === 'security' && (
            <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-xs max-w-lg space-y-5">
              <h2 className="text-lg font-extrabold text-gray-900 border-b border-gray-100 pb-3">Change Account Password</h2>

              {passMsg && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-800 flex items-center gap-2">
                  <FiCheckCircle className="text-emerald-600 w-4 h-4 shrink-0" /> {passMsg}
                </div>
              )}

              {passError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-bold text-rose-800 flex items-center gap-2">
                  <FiAlertTriangle className="text-rose-600 w-4 h-4 shrink-0" /> {passError}
                </div>
              )}

              <form onSubmit={handleChangePassword} className="space-y-4 text-xs">
                <div>
                  <label className="font-bold block mb-1 text-gray-700">Current Password *</label>
                  <input
                    type="password"
                    required
                    placeholder="Enter current password"
                    value={passData.currentPassword}
                    onChange={(e) => setPassData({ ...passData, currentPassword: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1 text-gray-700">New Password (Min 8 characters) *</label>
                  <input
                    type="password"
                    required
                    placeholder="Enter new password"
                    value={passData.newPassword}
                    onChange={(e) => setPassData({ ...passData, newPassword: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1 text-gray-700">Confirm New Password *</label>
                  <input
                    type="password"
                    required
                    placeholder="Confirm new password"
                    value={passData.confirmNewPassword}
                    onChange={(e) => setPassData({ ...passData, confirmNewPassword: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <button
                  type="submit"
                  disabled={passLoading}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold rounded-xl shadow-md transition"
                >
                  {passLoading ? 'Updating Password...' : 'Update Password'}
                </button>
              </form>
            </div>
          )}

        </main>
      </div>

      {/* Add / Edit Address Modal */}
      {showAddressModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 relative shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-extrabold text-gray-900 border-b border-gray-100 pb-3">
              {editingAddressId ? 'Edit Delivery Address' : 'Add New Delivery Address'}
            </h3>

            {addrError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-bold text-rose-700">
                {addrError}
              </div>
            )}

            {addrSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-700">
                {addrSuccess}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleGetCurrentLocation}
                disabled={locationLoading}
                className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg text-xs font-bold transition disabled:opacity-50"
              >
                {locationLoading ? 'Getting location...' : '📍 Use Current Location'}
              </button>
            </div>

            <form onSubmit={handleSaveAddress} className="space-y-3 text-xs">
              <div>
                <label className="font-bold block mb-1 text-gray-700">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rahul Kumar"
                  value={addrForm.fullName}
                  onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="font-bold block mb-1 text-gray-700">Mobile Number (10 Digits) *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 9876543210"
                  value={addrForm.phone}
                  onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold block mb-1 text-gray-700">PIN Code (6 Digits) *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 823001"
                    value={addrForm.pincode}
                    onChange={(e) => setAddrForm({ ...addrForm, pincode: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:outline-none focus:border-emerald-600 font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="font-bold block mb-1 text-gray-700">Address Type *</label>
                  <select
                    value={addrForm.addressType}
                    onChange={(e) => setAddrForm({ ...addrForm, addressType: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:outline-none focus:border-emerald-600 font-bold"
                  >
                    <option value="HOME">Home</option>
                    <option value="WORK">Work</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold block mb-1 text-gray-700">Flat / House No. / Building *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Flat 302, Sai Apartment"
                  value={addrForm.addressLine}
                  onChange={(e) => setAddrForm({ ...addrForm, addressLine: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="font-bold block mb-1 text-gray-700">Area / Street / Landmark *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Near Tower Chowk, AP Colony"
                  value={addrForm.areaLandmark}
                  onChange={(e) => setAddrForm({ ...addrForm, areaLandmark: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="font-bold block mb-1 text-gray-700">City</label>
                  <input
                    type="text"
                    value={addrForm.city}
                    onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1 text-gray-700">District</label>
                  <input
                    type="text"
                    value={addrForm.district}
                    onChange={(e) => setAddrForm({ ...addrForm, district: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1 text-gray-700">State</label>
                  <input
                    type="text"
                    value={addrForm.state}
                    onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center gap-2">
                <input
                  type="checkbox"
                  id="isDefaultCheckAccount"
                  checked={addrForm.isDefault}
                  onChange={(e) => setAddrForm({ ...addrForm, isDefault: e.target.checked })}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <label htmlFor="isDefaultCheckAccount" className="font-bold text-gray-700">
                  Set as default delivery address
                </label>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddressModal(false)}
                  className="w-1/2 py-3 border border-gray-300 rounded-xl font-bold hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-1/2 py-3 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition"
                >
                  {editingAddressId ? 'Update Address' : 'Save Address'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Account;
