import { Link, useLocation } from 'react-router-dom';
import Logo from '../Logo';
import { useAuth } from '../../context/AuthContext';
import { hasPermission } from '../../utils/adminPermissions';
import {
  FiGrid,
  FiShoppingBag,
  FiFolder,
  FiBox,
  FiUsers,
  FiCreditCard,
  FiFileText,
  FiSettings,
  FiBell,
  FiX,
  FiUserCheck
} from 'react-icons/fi';

const navGroups = [
  {
    title: 'MAIN',
    items: [
      { label: 'Dashboard', path: '/admin/dashboard', icon: FiGrid, module: 'dashboard' },
      { label: 'Notifications', path: '/admin/notifications', icon: FiBell, module: 'notifications' },
    ],
  },
  {
    title: 'CATALOG',
    items: [
      { label: 'Products', path: '/admin/products', icon: FiShoppingBag, module: 'products' },
      { label: 'Categories', path: '/admin/categories', icon: FiFolder, module: 'categories' },
    ],
  },
  {
    title: 'SALES',
    items: [
      { label: 'Orders', path: '/admin/orders', icon: FiBox, module: 'orders' },
      { label: 'Customers', path: '/admin/customers', icon: FiUsers, module: 'customers' },
      { label: 'Payments & Refunds', path: '/admin/payments', icon: FiCreditCard, module: 'payments' },
    ],
  },
  {
    title: 'LOGISTICS',
    items: [
      { label: 'Delivery Agents', path: '/admin/agents', icon: FiUserCheck, module: 'agents' },
    ],
  },
  {
    title: 'ANALYTICS',
    items: [
      { label: 'Reports', path: '/admin/reports', icon: FiFileText, module: 'reports' },
    ],
  },
  {
    title: 'SYSTEM',
    items: [
      { label: 'Settings', path: '/admin/settings', icon: FiSettings, module: 'settings' },
    ],
  },
];

const AdminSidebar = ({ mobileOpen, setMobileOpen }) => {
  const location = useLocation();
  const { user } = useAuth();

  const closeMobile = () => {
    if (setMobileOpen) setMobileOpen(false);
  };

  return (
    <>
      {/* Mobile Drawer Overlay Backdrop */}
      {mobileOpen && (
        <div
          onClick={closeMobile}
          className="fixed inset-0 bg-[#400849]/70 z-40 lg:hidden backdrop-blur-xs transition-opacity"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-[#310638] text-white flex flex-col border-r border-[#400849] transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-[#400849] shrink-0 bg-[#28052E]">
          <div className="flex items-center gap-2">
            <Logo variant="dark" size="sm" showTagline={false} to="/admin/dashboard" />
            <span className="text-[9px] font-black text-white bg-[#FF5A0A] px-2 py-0.5 rounded shadow-2xs uppercase tracking-wider">
              ADMIN
            </span>
          </div>

          {/* Close button for Mobile Drawer */}
          <button
            onClick={closeMobile}
            className="p-1.5 rounded-xl text-[#E7B0DE] hover:text-white hover:bg-[#400849] lg:hidden"
            aria-label="Close Sidebar"
          >
            <FiX className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation List */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5 custom-scrollbar">
          {navGroups.map((group) => {
            // Filter allowed items for this user's role
            const allowedItems = group.items.filter((item) =>
              hasPermission(user?.role, item.module)
            );

            if (allowedItems.length === 0) return null;

            return (
              <div key={group.title}>
                <div className="px-3 text-[10px] font-black text-[#E7B0DE]/70 uppercase tracking-widest mb-1.5">
                  {group.title}
                </div>
                <div className="space-y-1">
                  {allowedItems.map((item) => {
                    const Icon = item.icon;
                    const isActive =
                      location.pathname === item.path ||
                      (item.path !== '/admin/dashboard' && location.pathname.startsWith(item.path));

                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        onClick={closeMobile}
                        className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs transition-all ${
                          isActive
                            ? 'bg-[#FF5A0A] text-white font-black shadow-md'
                            : 'text-[#E7B0DE]/90 hover:text-white hover:bg-[#400849] font-bold'
                        }`}
                      >
                        <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#E7B0DE]'}`} />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer info inside sidebar */}
        <div className="p-3 border-t border-[#400849] shrink-0 bg-[#28052E]">
          <div className="flex items-center gap-2.5 px-2 py-1.5">
            <div className="w-8 h-8 rounded-xl bg-[#400849] border border-[#FF5A0A] text-[#FF5A0A] flex items-center justify-center font-black text-xs shadow-2xs">
              {user?.name?.charAt(0) || 'A'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-black text-white truncate">{user?.name || 'Admin User'}</p>
              <p className="text-[10px] text-[#E7B0DE] truncate uppercase font-bold">{user?.role || 'ADMIN'}</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

export default AdminSidebar;