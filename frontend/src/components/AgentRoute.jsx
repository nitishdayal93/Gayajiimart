import { Navigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FiShieldOff, FiTruck } from 'react-icons/fi';

const AgentRoute = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4">
        <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-xs font-bold text-slate-400">Verifying delivery agent credentials...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/agent/login" state={{ from: location }} replace />;
  }

  // Enforce role
  if (user.role !== 'DELIVERY_AGENT') {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4 text-center">
        <div className="w-16 h-16 bg-rose-500/10 text-rose-500 rounded-3xl flex items-center justify-center text-3xl mb-4 border border-rose-500/20">
          <FiShieldOff />
        </div>
        <h2 className="text-xl font-extrabold text-white">Delivery Partner Access Only</h2>
        <p className="text-xs text-slate-400 max-w-sm mt-2 mb-6">
          Your current account ({user.name} &bull; {user.role}) does not have delivery agent permissions.
        </p>
        <div className="flex gap-3">
          <Link
            to="/"
            className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl text-xs transition-all"
          >
            Go to Gaya Jii Mart Home
          </Link>
          <Link
            to="/agent/login"
            className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs transition-all"
          >
            Switch to Agent Login
          </Link>
        </div>
      </div>
    );
  }

  // Enforce active status
  if (user.status === 'blocked') {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4 text-center">
        <div className="w-16 h-16 bg-amber-500/10 text-amber-500 rounded-3xl flex items-center justify-center text-3xl mb-4 border border-amber-500/20">
          <FiTruck />
        </div>
        <h2 className="text-xl font-extrabold text-white">Agent Account Deactivated</h2>
        <p className="text-xs text-slate-400 max-w-sm mt-2 mb-6">
          Your delivery agent account has been deactivated. Please contact store management at Golbigha, Gaya.
        </p>
        <Link
          to="/"
          className="px-5 py-2.5 bg-slate-800 text-white font-bold rounded-xl text-xs"
        >
          Return to Store
        </Link>
      </div>
    );
  }

  return children;
};

export default AgentRoute;

