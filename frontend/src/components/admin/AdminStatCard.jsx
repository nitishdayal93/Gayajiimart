const accentMap = {
  emerald: {
    bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    iconBg: 'bg-emerald-100 text-emerald-800',
  },
  blue: {
    bg: 'bg-blue-50 text-blue-700 border-blue-200',
    iconBg: 'bg-blue-100 text-blue-800',
  },
  amber: {
    bg: 'bg-amber-50 text-amber-700 border-amber-200',
    iconBg: 'bg-amber-100 text-amber-800',
  },
  rose: {
    bg: 'bg-rose-50 text-rose-700 border-rose-200',
    iconBg: 'bg-rose-100 text-rose-800',
  },
  slate: {
    bg: 'bg-slate-50 text-slate-700 border-slate-200',
    iconBg: 'bg-slate-200 text-slate-900',
  },
};

const AdminStatCard = ({ label, value, icon: Icon, note, accent = 'slate', onClick }) => {
  const style = accentMap[accent] || accentMap.slate;

  return (
    <div
      onClick={onClick}
      className={`p-5 rounded-2xl bg-white border border-gray-200 shadow-2xs flex items-center justify-between transition-all ${
        onClick ? 'cursor-pointer hover:border-slate-400 hover:shadow-xs' : ''
      }`}
    >
      <div className="space-y-1 min-w-0 pr-2">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{label}</p>
        <p className="text-2xl font-extrabold text-slate-900 truncate tracking-tight">{value}</p>
        {note && <p className="text-[11px] font-bold text-slate-500 truncate">{note}</p>}
      </div>

      <div className={`w-12 h-12 rounded-2xl ${style.iconBg} flex items-center justify-center text-xl shrink-0`}>
        {Icon && <Icon />}
      </div>
    </div>
  );
};

export default AdminStatCard;
