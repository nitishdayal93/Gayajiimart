import { FiInbox } from 'react-icons/fi';

const AdminEmptyState = ({ title = 'No data available', message = 'No records found for this section.', action }) => {
  return (
    <div className="py-10 px-4 text-center bg-gray-50/60 border border-dashed border-gray-200 rounded-2xl space-y-2">
      <div className="w-10 h-10 bg-gray-200/80 text-gray-500 rounded-xl flex items-center justify-center text-xl mx-auto">
        <FiInbox />
      </div>
      <p className="text-xs font-bold text-slate-800">{title}</p>
      <p className="text-[11px] text-slate-500 max-w-sm mx-auto">{message}</p>
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
};

export default AdminEmptyState;
