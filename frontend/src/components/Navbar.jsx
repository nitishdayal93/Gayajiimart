import { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import Logo from './Logo';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { connectSocket, disconnectSocket } from '../utils/socket.js';
import {
  FiSearch,
  FiShoppingBag,
  FiShoppingCart,
  FiUser,
  FiMenu,
  FiX,
  FiMapPin,
  FiHome,
  FiGrid,
  FiHeart,
  FiLogOut,
  FiShield,
  FiChevronDown,
  FiTag,
  FiBell,
  FiCheck,
  FiPackage,
  FiTruck
} from 'react-icons/fi';
import api from '../services/api';

const Navbar = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [pincode, setPincode] = useState('823001');
  const [pincodeModal, setPincodeModal] = useState(false);
  const [pincodeStatus, setPincodeStatus] = useState(null);

  // All categories dropdown state
  const [categoryDropdownOpen, setCategoryDropdownOpen] = useState(false);
  const [categories, setCategories] = useState([]);
  const categoryMenuRef = useRef(null);

  // Notifications state
  const [unreadNotifCount, setUnreadNotifCount] = useState(0);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [recentNotifs, setRecentNotifs] = useState([]);
  const notifMenuRef = useRef(null);

  const { user, logout } = useAuth();
  const { cart, totalItemsCount, setIsDrawerOpen } = useCart();
  const { wishlistCount } = useWishlist();
  const navigate = useNavigate();

  // Fetch categories for "All Categories" dropdown
  useEffect(() => {
    let isMounted = true;
    const fetchCats = async () => {
      try {
        const res = await api.get('/categories');
        if (isMounted && res.data.success) {
          const catsData = res.data.data || res.data.categories || [];
          setCategories(catsData.filter((c) => !c.parentCategory));
        }
      } catch (err) {
        console.error('Navbar category fetch error:', err);
      }
    };
    fetchCats();
    return () => { isMounted = false; };
  }, []);

  // Fetch unread notifications count & setup Socket.io listener
  useEffect(() => {
    if (!user) {
      setUnreadNotifCount(0);
      setRecentNotifs([]);
      return;
    }

    let isMounted = true;
    const fetchUnreadCount = async () => {
      try {
        const res = await api.get('/notifications/unread-count');
        if (isMounted && res.data.success) {
          setUnreadNotifCount(res.data.unreadCount || 0);
        }
      } catch (err) {
        console.error('Fetch unread count error:', err);
      }
    };

    fetchUnreadCount();

    let localSocket = null;
    if (user) {
      const token = localStorage.getItem('token') || document.cookie.replace(/(?:(?:^|.*;\s*)token\s*\=\s*([^;]*).*$)|^.*$/, "$1");
      connectSocket(token, user.role).then(s => {
        if (!isMounted || !s) return;
        localSocket = s;
        // Ensure idempotent listener registration
        localSocket.off('notification', fetchUnreadCount);
        localSocket.on('notification', fetchUnreadCount);
      });
    } else {
      disconnectSocket();
    }

    return () => {
      isMounted = false;
      if (localSocket) {
        localSocket.off('notification', fetchUnreadCount);
      }
    };
  }, [user]);

  // Fetch recent notifications when notification dropdown is toggled
  const fetchRecentNotifs = async () => {
    try {
      const res = await api.get('/notifications?limit=5');
      if (res.data.success) {
        setRecentNotifs(res.data.notifications || []);
      }
    } catch (err) {
      console.error('Fetch recent notifications error:', err);
    }
  };

  const toggleNotifDropdown = () => {
    if (!notifDropdownOpen) {
      fetchRecentNotifs();
    }
    setNotifDropdownOpen(!notifDropdownOpen);
  };

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (categoryMenuRef.current && !categoryMenuRef.current.contains(event.target)) {
        setCategoryDropdownOpen(false);
      }
      if (notifMenuRef.current && !notifMenuRef.current.contains(event.target)) {
        setNotifDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await logout();
    setIsMobileMenuOpen(false);
    navigate('/login');
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const checkPincode = async (e) => {
    e.preventDefault();
    if (!pincode) return;
    try {
      const res = await api.get(`/delivery/check/${pincode}`);
      setPincodeStatus(res.data);
    } catch (err) {
      setPincodeStatus({ success: false, message: 'Unable to verify pincode' });
    }
  };

  const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'Shop', path: '/shop' },
    { name: 'Categories', path: '/categories' },
    { name: 'About Us', path: '/about' },
    { name: 'Contact', path: '/contact' },
  ];

  const userName = user?.name || 'User';
  const userFirstName = userName.split(' ')[0];
  const isAdminRole = ['admin', 'SUPER_ADMIN', 'ADMIN', 'PRODUCT_MANAGER', 'ORDER_MANAGER'].includes(user?.role);
  const isDeliveryAgent = user?.role === 'DELIVERY_AGENT';
  const cartTotalAmount = cart?.totalAmount || 0;

  return (
    <>
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-[#E7B0DE]/50 shadow-md transition-shadow">
        {/* Main Middle Header Deck */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 sm:py-3">
          <div className="flex items-center justify-between gap-4 lg:gap-8">
            
            {/* Handcrafted Natural Brand Logo */}
            <Logo variant="light" size="md" />

            {/* Main Integrated Search Bar - Spacious & Centered */}
            <form onSubmit={handleSearchSubmit} className="hidden md:flex flex-1 max-w-xl lg:max-w-2xl relative">
              <div className="flex w-full rounded-full border border-[#E7B0DE] bg-[#FDF8FC] overflow-hidden focus-within:border-[#400849] focus-within:ring-2 focus-within:ring-[#400849]/10 transition-all shadow-2xs">
                <div className="pl-4 flex items-center pointer-events-none text-[#400849]/50">
                  <FiSearch className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  placeholder="Search fresh vegetables, fruits, groceries, dairy, sweets..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-3 pr-4 py-2.5 bg-transparent text-xs sm:text-sm text-[#400849] font-medium focus:outline-none placeholder:text-[#400849]/40"
                />
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#FF5A0A] hover:bg-[#E04D05] text-white font-extrabold text-xs sm:text-sm transition-colors flex items-center gap-1.5 shrink-0"
                >
                  <span>Search</span>
                </button>
              </div>
            </form>

            {/* Account & Cart Controls */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              
              {/* Notification Bell Button */}
              {user && (
                <div className="relative" ref={notifMenuRef}>
                  <button
                    type="button"
                    onClick={toggleNotifDropdown}
                    className="relative p-2.5 text-[#400849] hover:text-[#FF5A0A] hover:bg-[#F8EEF6] rounded-full transition-all flex items-center justify-center border border-[#E7B0DE]/70 hover:border-[#E7B0DE]"
                    title="Notifications"
                  >
                    <FiBell className="w-5 h-5" />
                    {unreadNotifCount > 0 && (
                      <span className="absolute -top-1 -right-1 bg-[#FF5A0A] text-white text-[10px] font-black w-4 h-4 rounded-full flex items-center justify-center shadow-xs">
                        {unreadNotifCount}
                      </span>
                    )}
                  </button>

                  {/* Notification Dropdown Menu */}
                  {notifDropdownOpen && (
                    <div className="absolute top-full right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-[#E7B0DE] py-3 z-50 text-xs">
                      <div className="px-4 pb-2 border-b border-[#E7B0DE]/30 flex justify-between items-center">
                        <span className="font-black text-[#400849] text-sm">Notifications</span>
                        <Link
                          to="/notifications"
                          onClick={() => setNotifDropdownOpen(false)}
                          className="text-[11px] font-bold text-[#FF5A0A] hover:underline"
                        >
                          View All
                        </Link>
                      </div>

                      <div className="max-h-72 overflow-y-auto divide-y divide-[#E7B0DE]/20">
                        {recentNotifs.length === 0 ? (
                          <div className="p-4 text-center text-[#400849]/50">No recent notifications</div>
                        ) : (
                          recentNotifs.map((n) => (
                            <Link
                              key={n._id}
                              to={n.link || '/notifications'}
                              onClick={() => setNotifDropdownOpen(false)}
                              className={`block p-3 hover:bg-[#F8EEF6] transition ${
                                !n.isRead ? 'bg-[#F8EEF6]/60' : ''
                              }`}
                            >
                              <div className="flex items-start justify-between gap-1">
                                <h5 className="font-bold text-[#400849] truncate">{n.title}</h5>
                                {!n.isRead && (
                                  <span className="w-2 h-2 rounded-full bg-[#FF5A0A] shrink-0 mt-1"></span>
                                )}
                              </div>
                              <p className="text-[11px] text-[#400849]/80 mt-0.5 line-clamp-2">{n.message}</p>
                              <span className="text-[9px] text-[#400849]/50 mt-1 block">
                                {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </Link>
                          ))
                        )}
                      </div>

                      <div className="p-2 border-t border-[#E7B0DE]/30 bg-[#F8EEF6] rounded-b-2xl text-center">
                        <Link
                          to="/notifications"
                          onClick={() => setNotifDropdownOpen(false)}
                          className="text-[11px] font-bold text-[#400849] hover:text-[#FF5A0A] hover:underline"
                        >
                          Open Notification Center →
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Wishlist Button */}
              <Link
                to="/wishlist"
                className="relative p-2.5 text-[#400849] hover:text-[#FF5A0A] hover:bg-[#F8EEF6] border border-[#E7B0DE] rounded-full transition-all hidden sm:flex items-center justify-center shadow-xs"
                title="Wishlist"
              >
                <FiHeart className="w-5 h-5" />
                {wishlistCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-[#FF5A0A] text-white text-[10px] font-black w-4 h-4 rounded-full flex items-center justify-center shadow-xs">
                    {wishlistCount}
                  </span>
                )}
              </Link>

              {/* User Account / Sign In */}
              {user ? (
                <div className="flex items-center gap-1.5">
                  {isAdminRole && (
                    <Link
                      to="/admin/dashboard"
                      className="flex items-center gap-1.5 px-3 py-2 bg-[#FF5A0A] hover:bg-[#E04D05] text-white font-black rounded-full text-xs transition-all shadow-xs"
                      title="Admin Portal"
                    >
                      <FiShield className="w-4 h-4" />
                      <span className="hidden md:inline">Admin</span>
                    </Link>
                  )}
                  {isDeliveryAgent && (
                    <Link
                      to="/agent/dashboard"
                      className="flex items-center gap-1.5 px-3 py-2 bg-[#FF5A0A] hover:bg-[#E04D05] text-white font-black rounded-full text-xs transition-all shadow-xs"
                      title="Delivery Agent Portal"
                    >
                      <FiTruck className="w-4 h-4" />
                      <span className="hidden md:inline">Agent</span>
                    </Link>
                  )}
                  <Link
                    to="/orders"
                    className="p-2.5 text-[#400849] hover:text-[#FF5A0A] hover:bg-[#F8EEF6] border border-[#E7B0DE] rounded-full transition-all flex items-center justify-center shadow-xs"
                    title="My Orders"
                  >
                    <FiPackage className="w-5 h-5 text-[#FF5A0A]" />
                  </Link>
                  <Link
                    to="/account"
                    className="flex items-center gap-2 p-2.5 sm:px-3.5 sm:py-2 bg-[#400849] hover:bg-[#2A0530] text-white rounded-full text-xs font-bold transition-all shadow-xs"
                    title={`Account: ${userName}`}
                  >
                    <FiUser className="w-4 h-4 text-[#E7B0DE]" />
                    <span className="hidden md:inline">{userFirstName}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="p-2 text-[#400849]/60 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"
                    title="Logout"
                  >
                    <FiLogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <Link
                  to="/login"
                  title="Sign In / Register"
                  className="p-2.5 text-[#400849] hover:text-[#FF5A0A] hover:bg-[#F8EEF6] border border-[#E7B0DE] rounded-full transition-all flex items-center justify-center shadow-xs"
                >
                  <FiUser className="w-5 h-5" />
                </Link>
              )}

              {/* Cart Widget Button */}
              <button
                type="button"
                onClick={() => setIsDrawerOpen(true)}
                className="flex items-center gap-2 px-3.5 py-2 bg-[#400849] hover:bg-[#2A0530] border-2 border-[#FF5A0A] rounded-full transition-all shadow-md shrink-0 text-white"
                title="Cart"
              >
                <FiShoppingCart className="w-5 h-5 text-[#FF5A0A] shrink-0" />
                <div className="flex items-center gap-1.5 leading-none">
                  <span className="text-xs font-black text-white">
                    ₹{cartTotalAmount.toFixed(0)}
                  </span>
                  {totalItemsCount > 0 && (
                    <span className="bg-[#FF5A0A] text-white text-[10px] font-black px-1.5 py-0.5 rounded-full">
                      {totalItemsCount}
                    </span>
                  )}
                </div>
              </button>

              {/* Mobile Navigation Toggle */}
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="p-2.5 text-[#400849] hover:text-[#FF5A0A] lg:hidden rounded-xl hover:bg-[#F8EEF6] flex items-center justify-center"
              >
                {isMobileMenuOpen ? <FiX className="w-6 h-6" /> : <FiMenu className="w-6 h-6" />}
              </button>
            </div>

          </div>

          {/* Mobile Search Bar */}
          <div className="mt-3 md:hidden">
            <form onSubmit={handleSearchSubmit} className="flex">
              <input
                type="text"
                placeholder="Search items in Gaya..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-3.5 pr-3 py-2 bg-[#F8EEF6] border border-[#E7B0DE] border-r-0 rounded-l-xl text-xs text-[#400849] focus:outline-none focus:border-[#400849]"
              />
              <button type="submit" className="px-4 bg-[#FF5A0A] text-white rounded-r-xl font-bold text-xs">
                <FiSearch className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>

        {/* Sub-Header Navigation Row */}
        <div className="border-t border-[#E7B0DE]/40 bg-[#F8EEF6]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-12">
            
            {/* All Categories Dropdown Button */}
            <div className="relative" ref={categoryMenuRef}>
              <button
                type="button"
                onClick={() => setCategoryDropdownOpen(!categoryDropdownOpen)}
                className="flex items-center gap-2 px-4 py-2 bg-[#400849] hover:bg-[#2A0530] text-white font-bold text-xs sm:text-sm rounded-xl transition-all shadow-xs min-h-[38px]"
              >
                <FiGrid className="w-4 h-4 text-[#FF5A0A]" />
                <span>All categories</span>
                <FiChevronDown className={`w-4 h-4 text-[#E7B0DE] transition-transform ${categoryDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Category Dropdown Menu */}
              {categoryDropdownOpen && (
                <div className="absolute top-full left-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-[#E7B0DE] py-2 z-50">
                  <div className="px-4 py-2 border-b border-[#E7B0DE]/30 text-[11px] font-bold uppercase text-[#400849]/60">
                    Main Departments
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-gray-50">

                    {categories.length === 0 ? (
                      <div className="px-4 py-3 text-xs text-gray-400">Loading categories...</div>
                    ) : (
                      categories.map((cat) => (
                        <Link
                          key={cat._id}
                          to={`/category/${cat.slug}`}
                          onClick={() => setCategoryDropdownOpen(false)}
                          className="flex items-center gap-3 px-4 py-2.5 hover:bg-[#F8EEF6] text-xs font-semibold text-[#400849] hover:text-[#FF5A0A] transition-colors"
                        >
                          {cat.image ? (
                            <img src={cat.image} alt={cat.name} className="w-6 h-6 rounded-md object-cover" />
                          ) : (
                            <span className="w-6 h-6 rounded-md bg-[#E7B0DE]/40 text-[#400849] font-bold flex items-center justify-center text-[10px]">
                              {cat.name.charAt(0)}
                            </span>
                          )}
                          <span className="truncate">{cat.name}</span>
                        </Link>
                      ))
                    )}
                  </div>
                  <div className="p-2 bg-[#F8EEF6] border-t border-[#E7B0DE]/30 rounded-b-2xl">
                    <Link
                      to="/categories"
                      onClick={() => setCategoryDropdownOpen(false)}
                      className="block text-center text-xs font-bold text-[#FF5A0A] hover:underline py-1"
                    >
                      View All Categories →
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Desktop Nav Links */}
            <nav className="hidden lg:flex items-center gap-6 text-xs sm:text-sm font-bold text-[#400849]">
              {navLinks.map((link) => (
                <NavLink
                  key={link.name}
                  to={link.path}
                  className={({ isActive }) =>
                    `transition-colors hover:text-[#FF5A0A] py-1 ${
                      isActive ? 'text-[#FF5A0A] font-black border-b-2 border-[#FF5A0A]' : 'text-[#400849]'
                    }`
                  }
                >
                  {link.name}
                </NavLink>
              ))}
            </nav>



          </div>
        </div>

      </header>

      {/* Pincode Modal */}
      {pincodeModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 relative shadow-2xl border border-[#E7B0DE]">
            <button
              onClick={() => { setPincodeModal(false); setPincodeStatus(null); }}
              className="absolute top-4 right-4 text-[#400849]/50 hover:text-[#400849]"
            >
              <FiX className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-[#400849] flex items-center gap-2">
              <FiMapPin className="text-[#FF5A0A]" /> Delivery Location
            </h3>
            <p className="text-xs text-[#400849]/70 mt-1">Select your Gaya PIN code for express 2-hour delivery</p>
            <form onSubmit={checkPincode} className="mt-4 flex gap-2">
              <input
                type="text"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                className="flex-1 px-4 py-2 border border-[#E7B0DE] rounded-xl text-sm font-semibold text-[#400849] focus:outline-none focus:border-[#400849]"
                placeholder="Enter PIN code"
              />
              <button
                type="submit"
                className="px-5 py-2 bg-[#FF5A0A] text-white rounded-xl text-sm font-bold hover:bg-[#E04D05]"
              >
                Check
              </button>
            </form>
            {pincodeStatus && (
              <div className={`mt-4 p-3 rounded-xl text-xs font-semibold ${pincodeStatus.isServiceable ? 'bg-[#F8EEF6] text-[#400849] border border-[#E7B0DE]' : 'bg-rose-50 text-rose-800 border border-rose-200'}`}>
                {pincodeStatus.message}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile Bottom Bar */}
      <div className="fixed bottom-0 inset-x-0 bg-white border-t border-[#E7B0DE]/70 z-40 lg:hidden shadow-lg">
        <div className="grid grid-cols-5 h-14">
          <NavLink to="/" className={({ isActive }) => `flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold ${isActive ? 'text-[#FF5A0A]' : 'text-[#400849]/70'}`}>
            <FiHome className="w-5 h-5" />
            <span>Home</span>
          </NavLink>
          <NavLink to="/categories" className={({ isActive }) => `flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold ${isActive ? 'text-[#FF5A0A]' : 'text-[#400849]/70'}`}>
            <FiGrid className="w-5 h-5" />
            <span>Categories</span>
          </NavLink>
          <NavLink to="/shop" className={({ isActive }) => `flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold ${isActive ? 'text-[#FF5A0A]' : 'text-[#400849]/70'}`}>
            <FiShoppingBag className="w-5 h-5" />
            <span>Shop</span>
          </NavLink>
          <button onClick={() => setIsDrawerOpen(true)} className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold text-[#400849]/70 relative">
            <div className="relative">
              <FiShoppingBag className="w-5 h-5" />
              {totalItemsCount > 0 && (
                <span className="absolute -top-1 -right-2 bg-[#FF5A0A] text-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center shadow-2xs">
                  {totalItemsCount}
                </span>
              )}
            </div>
            <span>Cart</span>
          </button>
          <NavLink to={user ? "/account" : "/login"} className={({ isActive }) => `flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold ${isActive ? 'text-[#FF5A0A]' : 'text-[#400849]/70'}`}>
            <FiUser className="w-5 h-5" />
            <span>{user ? "Account" : "Login"}</span>
          </NavLink>
        </div>
      </div>
    </>
  );
};

export default Navbar;
