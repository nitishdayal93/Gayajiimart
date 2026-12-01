import { FiAlertCircle, FiRefreshCw } from 'react-icons/fi';

const AdminErrorState = ({
  title = 'Unable to load dashboard data',
  message = 'Please ensure the backend server and MongoDB database are running properly.',
  onRetry,
}) => {
  return (
    <div className="py-12 px-6 bg-white rounded-3xl border border-red-200 shadow-2xs text-center max-w-xl mx-auto space-y-4">
      <div className="w-12 h-12 bg-red-100 text-red-600 rounded-2xl flex items-center justify-center text-2xl mx-auto">
        <FiAlertCircle />
      </div>
      <div>
        <h3 className="text-base font-extrabold text-slate-900">{title}</h3>
        <p className="text-xs text-slate-600 mt-1">{message}</p>
      </div>
      {onRetry && (
        <button
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-all shadow-sm"
        >
          <FiRefreshCw className="w-3.5 h-3.5" />
          <span>Retry</span>
        </button>
      )}
    </div>
  );
};

export default AdminErrorState;
