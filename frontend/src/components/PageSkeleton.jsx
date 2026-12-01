const PageSkeleton = () => {
  return (
    <div className="min-h-screen bg-[#F8EEF6] animate-pulse">
      {/* Top Navbar Placeholder */}
      <div className="bg-white border-b border-[#E7B0DE]/40 h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between">
        <div className="w-36 h-8 bg-[#F1DCED] rounded-xl"></div>
        <div className="hidden sm:block w-80 h-9 bg-[#F8EEF6] rounded-full border border-[#E7B0DE]/40"></div>
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-[#F1DCED] rounded-full"></div>
          <div className="w-20 h-9 bg-[#F1DCED] rounded-full"></div>
        </div>
      </div>

      {/* Main Content Skeleton */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <div className="space-y-3">
          <div className="w-40 h-4 bg-[#E7B0DE]/60 rounded-full"></div>
          <div className="w-72 sm:w-96 h-8 bg-[#E7B0DE]/80 rounded-xl"></div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {[...Array(8)].map((_, i) => (
            <div
              key={i}
              className="bg-white rounded-2xl border border-[#E7B0DE]/40 p-3 space-y-3"
            >
              <div className="w-full h-36 sm:h-44 bg-[#F8EEF6] rounded-xl"></div>
              <div className="w-3/4 h-4 bg-[#F1DCED] rounded-md"></div>
              <div className="w-1/2 h-3 bg-[#F8EEF6] rounded-md"></div>
              <div className="flex items-center justify-between pt-1">
                <div className="w-16 h-5 bg-[#F1DCED] rounded-md"></div>
                <div className="w-16 h-8 bg-[#FFE7D6] rounded-xl"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PageSkeleton;

