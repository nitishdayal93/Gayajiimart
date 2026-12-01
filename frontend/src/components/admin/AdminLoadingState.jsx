const AdminLoadingState = ({ message = 'Loading dashboard analytics...' }) => {
  return (
    <div className="py-16 px-4 flex flex-col items-center justify-center text-center space-y-4 bg-white rounded-3xl border border-gray-200 shadow-2xs">
      <div className="w-10 h-10 border-4 border-slate-900 border-t-transparent rounded-full animate-spin"></div>
      <p className="text-xs font-bold text-slate-600 tracking-wide">{message}</p>
    </div>
  );
};

export default AdminLoadingState;
