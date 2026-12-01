import { Navigate, useLocation, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ADMIN_ROLES, hasPermission } from '../utils/adminPermissions';
import { FiShieldOff, FiTruck, FiLogOut } from 'react-icons/fi';

const AdminRoute = ({ children, module }) => {
  const { user, loading, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-4">
        <div className="w-10 h-10 border-4 border-slate-900 border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-xs font-bold text-slate-500">Checking admin security credentials...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  const isAdminUser = ADMIN_ROLES.includes(user.role);
  const isAllowedModule = module ? hasPermission(user.role, module) : true;

  if (!isAdminUser || !isAllowedModule) {
    const isDeliveryAgent = user.role === 'DELIVERY_AGENT';

    const handleSwitchToAdmin = async () => {
      await logout();
      navigate('/admin/login', { replace: true });
    };

    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-3xl flex items-center justify-center text-3xl mb-4 border border-rose-100 shadow-2xs">
          <FiShieldOff />
        </div>
        <h2 className="text-xl font-extrabold text-slate-900">Access Denied</h2>
        <p className="text-xs text-slate-600 max-w-md mt-2 mb-6 leading-relaxed">
          {isDeliveryAgent
            ? `Aap abhi Delivery Agent account (${user.name || user.email}) se logged in hain. Admin Panel ke liye Admin account chahiye.`
            : `Your account (${user.role}) does not have permission to access this administrative module.`}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          {isDeliveryAgent ? (
            <>
              <Link
                to="/agent/dashboard"
                className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs transition-all flex items-center gap-2 shadow-xs"
              >
                <FiTruck className="w-4 h-4" />
                <span>Go to Delivery Partner Portal</span>
              </Link>
              <button
                type="button"
                onClick={handleSwitchToAdmin}
                className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition-all flex items-center gap-2 shadow-xs"
              >
                <FiLogOut className="w-4 h-4" />
                <span>Switch to Admin Login</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/"
                className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl text-xs transition-all"
              >
                Go to Storefront
              </Link>
              <button
                type="button"
                onClick={handleSwitchToAdmin}
                className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition-all"
              >
                Login as Administrator
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  return children;
};

export default AdminRoute;
