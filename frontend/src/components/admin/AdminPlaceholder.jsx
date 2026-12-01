import AdminPageHeader from './AdminPageHeader';
import { FiClock } from 'react-icons/fi';

const AdminPlaceholder = ({ moduleName, description }) => {
  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={moduleName}
        description={description || `${moduleName} management interface`}
      />

      <div className="bg-white rounded-3xl border border-gray-200 p-8 sm:p-12 text-center shadow-2xs max-w-2xl mx-auto space-y-4">
        <div className="w-14 h-14 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center text-2xl mx-auto border border-amber-200">
          <FiClock />
        </div>
        <div>
          <span className="bg-amber-100 text-amber-800 text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full">
            Coming in Next Stage
          </span>
          <h2 className="text-xl font-extrabold text-slate-900 mt-3">{moduleName} Module</h2>
          <p className="text-xs text-slate-600 mt-1 max-w-md mx-auto leading-relaxed">
            The foundation for {moduleName} is prepared in the backend. Detailed control interface will be enabled in the upcoming module stage.
          </p>
        </div>
        <div className="pt-2">
          <a
            href="/admin/dashboard"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 text-white font-bold text-xs rounded-xl hover:bg-slate-800 transition-all shadow-sm"
          >
            Back to Admin Dashboard
          </a>
        </div>
      </div>
    </div>
  );
};

export default AdminPlaceholder;
