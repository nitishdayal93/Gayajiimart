import { FiCheck, FiClock, FiTruck, FiPackage, FiHome, FiXCircle } from 'react-icons/fi';

const STAGES = [
  { key: 'Pending', label: 'Order Placed', icon: FiClock }, // Mapping Pending to Order Placed based on standard flow
  { key: 'Confirmed', label: 'Confirmed', icon: FiCheck },
  { key: 'Processing', label: 'Processing', icon: FiPackage },
  { key: 'Packed', label: 'Packed', icon: FiPackage },
  { key: 'Shipped', label: 'Shipped', icon: FiTruck },
  { key: 'Out for Delivery', label: 'Out for Delivery', icon: FiTruck },
  { key: 'Delivered', label: 'Delivered', icon: FiHome }
];

export default function OrderTimeline({ status, trackingHistory = [] }) {
  if (status === 'Cancelled') {
    return (
      <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 flex items-center gap-3">
        <FiXCircle className="w-6 h-6 text-rose-600 shrink-0" />
        <div>
          <h4 className="font-bold text-sm">Order Cancelled</h4>
          <p className="text-xs">This order has been cancelled.</p>
        </div>
      </div>
    );
  }

  // Treat 'Pending' as 'Order Placed' if tracking history uses 'Order Placed'
  const effectiveStatus = status === 'Order Placed' ? 'Pending' : status;
  
  // Find current stage index.
  const currentStageIndex = STAGES.findIndex(s => s.key === effectiveStatus);
  const activeIndex = currentStageIndex > -1 ? currentStageIndex : 0;

  return (
    <div className="py-2 pl-2">
      <div className="relative border-l-2 border-gray-100 ml-3 space-y-6 pb-2">
        {STAGES.map((stage, idx) => {
          const isCompleted = idx <= activeIndex;
          const isCurrent = idx === activeIndex;
          
          // Match by key or by label because old history might use 'Order Placed'
          const historyEntry = trackingHistory.find(
            h => h.status === stage.key || h.status === stage.label || (stage.key === 'Pending' && h.status === 'Order Placed')
          );
          
          const Icon = stage.icon;

          return (
            <div key={stage.key} className="relative pl-6">
              {/* Timeline Dot */}
              <div
                className={`absolute -left-[11px] top-0 w-5 h-5 rounded-full flex items-center justify-center transition-all ${
                  isCurrent 
                    ? 'bg-emerald-600 text-white ring-4 ring-emerald-100' 
                    : isCompleted
                    ? 'bg-emerald-500 text-white'
                    : 'bg-white border-2 border-gray-200 text-gray-300'
                }`}
              >
                {isCompleted ? <FiCheck className="w-3 h-3" /> : <div className="w-1.5 h-1.5 bg-gray-200 rounded-full" />}
              </div>

              {/* Content */}
              <div className="flex flex-col">
                <span className={`text-sm font-bold ${isCurrent ? 'text-gray-900' : isCompleted ? 'text-gray-700' : 'text-gray-400'}`}>
                  {stage.label}
                </span>
                
                {historyEntry ? (
                  <span className="text-[10px] text-gray-500 mt-0.5">
                    {new Date(historyEntry.timestamp).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                  </span>
                ) : (
                  <span className="text-[10px] text-gray-300 mt-0.5">Pending</span>
                )}
                
                {historyEntry && historyEntry.note && isCurrent && (
                  <p className="text-[11px] text-gray-600 mt-1 bg-gray-50 p-2 rounded-lg border border-gray-100">
                    {historyEntry.note}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
