import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import AdminStatCard from '../../components/admin/AdminStatCard';
import AdminLoadingState from '../../components/admin/AdminLoadingState';
import AdminErrorState from '../../components/admin/AdminErrorState';
import AdminEmptyState from '../../components/admin/AdminEmptyState';
import {
  FiTruck,
  FiPlus,
  FiCheckCircle,
  FiSlash,
  FiSearch,
  FiEdit,
  FiTrash2,
  FiChevronLeft,
  FiChevronRight,
  FiX,
  FiRefreshCw,
  FiAlertTriangle,
  FiMapPin,
  FiDollarSign,
  FiClock,
  FiFilter
} from 'react-icons/fi';

export default function AdminDelivery() {
  const navigate = useNavigate();

  const [areas, setAreas] = useState([]);
  const [summary, setSummary] = useState({
    totalAreas: 0,
    serviceableCount: 0,
    nonServiceableCount: 0
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [cityFilter, setCityFilter] = useState('all');
  const [stateFilter, setStateFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  // Status Toggle / Delete Modal State
  const [selectedArea, setSelectedArea] = useState(null);
  const [actionType, setActionType] = useState(null); // 'TOGGLE' or 'DELETE'
  const [actionLoading, setActionLoading] = useState(false);

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 400);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  const fetchDeliveryAreas = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        search: debouncedSearch,
        status: statusFilter,
        city: cityFilter,
        state: stateFilter,
        sort: sortBy
      };

      const res = await api.get('/admin/delivery', { params });
      if (res.data.success) {
        setAreas(res.data.areas || []);
        if (res.data.summary) setSummary(res.data.summary);
        if (res.data.pagination) setPagination(res.data.pagination);
      }
    } catch (err) {
      console.error('Error fetching delivery areas:', err);
      setError(err.response?.data?.message || 'Failed to load delivery areas');
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, debouncedSearch, statusFilter, cityFilter, stateFilter, sortBy]);

  useEffect(() => {
    fetchDeliveryAreas();
  }, [fetchDeliveryAreas]);

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= pagination.totalPages) {
      setPagination((prev) => ({ ...prev, page: newPage }));
    }
  };

  const handleToggleQuick = async (areaItem) => {
    try {
      const res = await api.patch(`/admin/delivery/${areaItem._id}/status`);
      if (res.data.success) {
        setAreas((prev) =>
          prev.map((a) => (a._id === areaItem._id ? { ...a, isServiceable: res.data.area.isServiceable, isActive: res.data.area.isActive } : a))
        );
        fetchDeliveryAreas();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to toggle status');
    }
  };

  const confirmAction = async () => {
    if (!selectedArea || !actionType) return;
    try {
      setActionLoading(true);
      if (actionType === 'DELETE') {
        const res = await api.delete(`/admin/delivery/${selectedArea._id}`);
        if (res.data.success) {
          fetchDeliveryAreas();
        }
      } else if (actionType === 'TOGGLE') {
        await handleToggleQuick(selectedArea);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Action failed');
    } finally {
      setActionLoading(false);
      setSelectedArea(null);
      setActionType(null);
    }
  };

  if (loading && areas.length === 0) {
    return <AdminLoadingState message="Loading Gaya Jii Mart delivery areas..." />;
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <AdminPageHeader
        title="Delivery Areas & PIN Codes"
        description="Manage serviceable PIN codes, delivery charges, free delivery thresholds, and estimated delivery windows."
        actionLabel="Add Delivery Area"
        actionIcon={FiPlus}
        onAction={() => navigate('/admin/delivery/new')}
      />

      {/* Summary Metrics Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <AdminStatCard
          title="Total PIN Codes"
          value={summary.totalAreas}
          icon={FiMapPin}
          color="amber"
          subtitle="Registered postal zones"
        />
        <AdminStatCard
          title="Serviceable PINs"
          value={summary.serviceableCount}
          icon={FiCheckCircle}
          color="emerald"
          subtitle="Active delivery zones"
        />
        <AdminStatCard
          title="Non-Serviceable PINs"
          value={summary.nonServiceableCount}
          icon={FiSlash}
          color="rose"
          subtitle="Currently paused zones"
        />
      </div>

      {/* Search, Filter & Sort Controls */}
      <div className="bg-white border border-gray-200 shadow-2xs rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          {/* Search Box */}
          <div className="relative flex-1">
            <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPagination((p) => ({ ...p, page: 1 }));
              }}
              placeholder="Search by PIN code, area, city, district or state..."
              className="w-full bg-slate-50 border border-gray-200 rounded-xl pl-10 pr-4 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-slate-900 focus:bg-white placeholder:text-gray-400 transition-colors"
            />
            {searchTerm && (
              <button
                onClick={() => {
                  setSearchTerm('');
                  setPagination((p) => ({ ...p, page: 1 }));
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-slate-900"
              >
                <FiX className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Filters & Sorting */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPagination((p) => ({ ...p, page: 1 }));
              }}
              className="bg-slate-50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:border-slate-900 focus:bg-white"
            >
              <option value="all">All Status</option>
              <option value="serviceable">Serviceable Only</option>
              <option value="non-serviceable">Non-Serviceable Only</option>
            </select>

            {/* Sort Dropdown */}
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPagination((p) => ({ ...p, page: 1 }));
              }}
              className="bg-slate-50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:border-slate-900 focus:bg-white"
            >
              <option value="newest">Sort: Newest</option>
              <option value="oldest">Sort: Oldest</option>
              <option value="pincode_asc">PIN (Ascending)</option>
              <option value="pincode_desc">PIN (Descending)</option>
              <option value="area_asc">Area A-Z</option>
              <option value="charge_asc">Delivery Charge: Low to High</option>
              <option value="charge_desc">Delivery Charge: High to Low</option>
            </select>

            {/* Refresh Button */}
            <button
              onClick={fetchDeliveryAreas}
              className="p-2.5 rounded-xl border border-gray-200 bg-slate-50 text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              title="Refresh delivery areas list"
            >
              <FiRefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <AdminErrorState
          title="Error Loading Delivery Areas"
          description={error}
          onRetry={fetchDeliveryAreas}
        />
      )}

      {/* Empty State */}
      {!error && !loading && areas.length === 0 && (
        <AdminEmptyState
          icon={FiTruck}
          title="No Delivery Areas Found"
          description={
            debouncedSearch || statusFilter !== 'all'
              ? 'No delivery PIN codes match your search criteria or active status filter.'
              : 'You have not configured any delivery PIN code areas yet.'
          }
          actionLabel="Create Delivery Area"
          onAction={() => navigate('/admin/delivery/new')}
        />
      )}

      {/* Content Area: Table (Desktop) & Cards (Mobile) */}
      {!error && areas.length > 0 && (
        <>
          {/* Desktop Table View (Hidden on mobile) */}
          <div className="hidden lg:block bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-950/60 border-b border-slate-800 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="py-3.5 px-4">PIN Code</th>
                    <th className="py-3.5 px-4">Area / Locality</th>
                    <th className="py-3.5 px-4">City / State</th>
                    <th className="py-3.5 px-4 text-center">Serviceable</th>
                    <th className="py-3.5 px-4 text-right">Delivery Charge</th>
                    <th className="py-3.5 px-4 text-right">Free Delivery Above</th>
                    <th className="py-3.5 px-4 text-right">Min Order</th>
                    <th className="py-3.5 px-4 text-center">ETA</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-xs">
                  {areas.map((area) => {
                    const isServ = area.isServiceable || area.isActive;
                    return (
                      <tr key={area._id} className="hover:bg-slate-800/40 transition-colors">
                        {/* PIN Code */}
                        <td className="py-3.5 px-4">
                          <span className="font-mono font-black text-amber-400 text-sm tracking-wider bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-lg inline-block">
                            {area.pincode}
                          </span>
                        </td>

                        {/* Area Name */}
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-white block">{area.areaName || area.area}</span>
                          {area.district && area.district !== area.city && (
                            <span className="text-[10px] text-slate-400 block">{area.district} Dist.</span>
                          )}
                        </td>

                        {/* City / State */}
                        <td className="py-3.5 px-4 text-slate-300">
                          <span>{area.city}</span>, <span className="text-slate-400">{area.state}</span>
                        </td>

                        {/* Serviceability Badge */}
                        <td className="py-3.5 px-4 text-center">
                          <button
                            onClick={() => handleToggleQuick(area)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all ${
                              isServ
                                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'
                                : 'bg-rose-500/10 border-rose-500/30 text-rose-400 hover:bg-rose-500/20'
                            }`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${isServ ? 'bg-emerald-400' : 'bg-rose-400'}`} />
                            <span>{isServ ? 'Serviceable' : 'Paused'}</span>
                          </button>
                        </td>

                        {/* Delivery Charge */}
                        <td className="py-3.5 px-4 text-right font-bold text-slate-200">
                          ₹{area.deliveryCharge ?? 30}
                        </td>

                        {/* Free Delivery Above */}
                        <td className="py-3.5 px-4 text-right text-slate-300 font-semibold">
                          {(area.freeDeliveryAbove ?? area.minFreeDeliveryAmount) > 0 ? (
                            <span className="text-emerald-400">₹{area.freeDeliveryAbove ?? area.minFreeDeliveryAmount}</span>
                          ) : (
                            <span className="text-slate-500">None</span>
                          )}
                        </td>

                        {/* Min Order Value */}
                        <td className="py-3.5 px-4 text-right text-slate-300">
                          {area.minimumOrderValue > 0 ? `₹${area.minimumOrderValue}` : <span className="text-slate-500">₹0</span>}
                        </td>

                        {/* ETA Days */}
                        <td className="py-3.5 px-4 text-center text-slate-300">
                          <span className="bg-slate-800 text-slate-300 px-2 py-0.5 rounded text-[11px] font-mono">
                            {area.estimatedDeliveryMinDays === area.estimatedDeliveryMaxDays
                              ? `${area.estimatedDeliveryMinDays || 1} Day`
                              : `${area.estimatedDeliveryMinDays || 1}-${area.estimatedDeliveryMaxDays || 2} Days`}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-right space-x-1">
                          <button
                            onClick={() => navigate(`/admin/delivery/${area._id}/edit`)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-amber-400 hover:bg-slate-800 transition-colors"
                            title="Edit delivery area"
                          >
                            <FiEdit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              setSelectedArea(area);
                              setActionType('DELETE');
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                            title="Delete delivery area"
                          >
                            <FiTrash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card List View (For viewports < 1024px) */}
          <div className="lg:hidden space-y-3">
            {areas.map((area) => {
              const isServ = area.isServiceable || area.isActive;
              return (
                <div
                  key={area._id}
                  className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3.5 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="font-mono font-extrabold text-amber-400 text-xs tracking-wider bg-amber-500/10 border border-amber-500/20 px-2.5 py-0.5 rounded-md inline-block mb-1">
                        PIN: {area.pincode}
                      </span>
                      <h3 className="text-sm font-bold text-white">{area.areaName || area.area}</h3>
                      <p className="text-xs text-slate-400">
                        {area.city}, {area.state}
                      </p>
                    </div>

                    <button
                      onClick={() => handleToggleQuick(area)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-extrabold border shrink-0 transition-all ${
                        isServ
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                          : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${isServ ? 'bg-emerald-400' : 'bg-rose-400'}`} />
                      <span>{isServ ? 'Serviceable' : 'Paused'}</span>
                    </button>
                  </div>

                  {/* Pricing grid */}
                  <div className="grid grid-cols-2 gap-2 text-xs bg-slate-950 p-2.5 rounded-xl border border-slate-800/80">
                    <div>
                      <span className="text-[10px] text-slate-400 block font-semibold">Delivery Charge</span>
                      <span className="font-bold text-white">₹{area.deliveryCharge ?? 30}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block font-semibold">Free Delivery Above</span>
                      <span className="font-bold text-emerald-400">
                        {(area.freeDeliveryAbove ?? area.minFreeDeliveryAmount) > 0 ? `₹${area.freeDeliveryAbove ?? area.minFreeDeliveryAmount}` : 'None'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block font-semibold">Min Order</span>
                      <span className="font-bold text-slate-300">
                        {area.minimumOrderValue > 0 ? `₹${area.minimumOrderValue}` : '₹0'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block font-semibold">Estimated Delivery</span>
                      <span className="font-bold text-slate-300">
                        {area.estimatedDeliveryMinDays === area.estimatedDeliveryMaxDays
                          ? `${area.estimatedDeliveryMinDays || 1} Day`
                          : `${area.estimatedDeliveryMinDays || 1}-${area.estimatedDeliveryMaxDays || 2} Days`}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-800/60">
                    <button
                      onClick={() => navigate(`/admin/delivery/${area._id}/edit`)}
                      className="px-3 py-1.5 rounded-lg border border-slate-700 text-slate-300 text-xs font-bold flex items-center gap-1.5 hover:bg-slate-800"
                    >
                      <FiEdit className="w-3.5 h-3.5 text-amber-400" />
                      <span>Edit</span>
                    </button>
                    <button
                      onClick={() => {
                        setSelectedArea(area);
                        setActionType('DELETE');
                      }}
                      className="px-3 py-1.5 rounded-lg border border-rose-500/30 text-rose-400 text-xs font-bold flex items-center gap-1.5 hover:bg-rose-500/10"
                    >
                      <FiTrash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Server-Side Pagination Bar */}
          {pagination.totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-4 rounded-2xl">
              <div className="text-xs text-slate-400">
                Showing <span className="font-bold text-white">{(pagination.page - 1) * pagination.limit + 1}</span> to{' '}
                <span className="font-bold text-white">
                  {Math.min(pagination.page * pagination.limit, pagination.total)}
                </span>{' '}
                of <span className="font-bold text-white">{pagination.total}</span> delivery areas
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handlePageChange(pagination.page - 1)}
                  disabled={pagination.page <= 1}
                  className="p-2 rounded-xl border border-slate-800 bg-slate-950 text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-800 transition-colors"
                >
                  <FiChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-bold text-slate-300 px-3">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <button
                  onClick={() => handlePageChange(pagination.page + 1)}
                  disabled={pagination.page >= pagination.totalPages}
                  className="p-2 rounded-xl border border-slate-800 bg-slate-950 text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-800 transition-colors"
                >
                  <FiChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Delete Confirmation Modal */}
      {selectedArea && actionType === 'DELETE' && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-400">
              <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center font-bold">
                <FiAlertTriangle className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-white">Delete Delivery Area?</h3>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Are you sure you want to delete delivery configuration for PIN Code{' '}
              <span className="font-mono font-bold text-amber-400">{selectedArea.pincode}</span> ({selectedArea.areaName})?
              Past orders for this PIN will retain their snapshotted delivery charges.
            </p>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
              <button
                onClick={() => {
                  setSelectedArea(null);
                  setActionType(null);
                }}
                className="px-4 py-2 rounded-xl border border-slate-700 text-slate-300 text-xs font-bold hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={confirmAction}
                disabled={actionLoading}
                className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold flex items-center gap-2 disabled:opacity-50"
              >
                {actionLoading ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
