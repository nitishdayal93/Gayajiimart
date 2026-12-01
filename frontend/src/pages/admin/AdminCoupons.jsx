import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import AdminStatCard from '../../components/admin/AdminStatCard';
import AdminLoadingState from '../../components/admin/AdminLoadingState';
import AdminErrorState from '../../components/admin/AdminErrorState';
import AdminEmptyState from '../../components/admin/AdminEmptyState';
import {
  FiTag,
  FiPlus,
  FiCheckCircle,
  FiClock,
  FiAlertCircle,
  FiSlash,
  FiSearch,
  FiEdit,
  FiTrash2,
  FiChevronLeft,
  FiChevronRight,
  FiX,
  FiRefreshCw,
  FiAlertTriangle
} from 'react-icons/fi';

export default function AdminCoupons() {
  const navigate = useNavigate();

  const [coupons, setCoupons] = useState([]);
  const [summary, setSummary] = useState({
    totalCoupons: 0,
    activeCoupons: 0,
    scheduledCoupons: 0,
    expiredCoupons: 0,
    disabledCoupons: 0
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
  const [sortBy, setSortBy] = useState('newest');

  // Delete/Deactivate Modal State
  const [selectedCoupon, setSelectedCoupon] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 400);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  const fetchCoupons = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        search: debouncedSearch,
        status: statusFilter,
        sort: sortBy
      };

      const res = await api.get('/admin/coupons', { params });
      if (res.data.success) {
        setCoupons(res.data.coupons || []);
        if (res.data.summary) setSummary(res.data.summary);
        if (res.data.pagination) setPagination(res.data.pagination);
      }
    } catch (err) {
      console.error('Error fetching coupons:', err);
      setError(err.response?.data?.message || 'Failed to load coupons');
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, debouncedSearch, statusFilter, sortBy]);

  useEffect(() => {
    fetchCoupons();
  }, [fetchCoupons]);

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= pagination.totalPages) {
      setPagination((prev) => ({ ...prev, page: newPage }));
    }
  };

  const handleToggleStatus = async (coupon) => {
    try {
      const res = await api.patch(`/admin/coupons/${coupon._id}/status`);
      if (res.data.success) {
        fetchCoupons();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error updating coupon status');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!selectedCoupon) return;
    try {
      setDeleting(true);
      const res = await api.delete(`/admin/coupons/${selectedCoupon._id}`);
      if (res.data.success) {
        alert(res.data.message);
        setSelectedCoupon(null);
        fetchCoupons();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error deleting coupon');
    } finally {
      setDeleting(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'active':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-emerald-100 text-emerald-800 border border-emerald-200">
            Active
          </span>
        );
      case 'scheduled':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-amber-100 text-amber-800 border border-amber-200">
            Scheduled
          </span>
        );
      case 'expired':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-rose-100 text-rose-800 border border-rose-200">
            Expired
          </span>
        );
      case 'disabled':
      default:
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-slate-100 text-slate-700 border border-slate-200">
            Disabled
          </span>
        );
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <AdminPageHeader
        title="Coupons & Offers"
        description="Create, manage and monitor promotional discount coupons."
      >
        <button
          onClick={() => navigate('/admin/coupons/new')}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-md transition-all shrink-0"
        >
          <FiPlus className="text-sm" /> Create Coupon
        </button>
      </AdminPageHeader>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <AdminStatCard
          label="Total Coupons"
          value={summary.totalCoupons}
          icon={FiTag}
          accent="blue"
        />
        <AdminStatCard
          label="Active"
          value={summary.activeCoupons}
          icon={FiCheckCircle}
          accent="emerald"
        />
        <AdminStatCard
          label="Scheduled"
          value={summary.scheduledCoupons}
          icon={FiClock}
          accent="amber"
        />
        <AdminStatCard
          label="Expired"
          value={summary.expiredCoupons}
          icon={FiAlertCircle}
          accent="rose"
        />
        <AdminStatCard
          label="Disabled"
          value={summary.disabledCoupons}
          icon={FiSlash}
          accent="slate"
        />
      </div>

      {/* Search & Filter Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-2xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Search Box */}
          <div className="relative">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
            <input
              type="text"
              placeholder="Search coupon code, description..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              className="w-full pl-9 pr-8 py-2 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <FiX className="text-xs" />
              </button>
            )}
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              className="w-full py-2 px-3 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all bg-white text-slate-700 font-medium"
            >
              <option value="all">All Statuses & Types</option>
              <option value="active">Active Offers Only</option>
              <option value="scheduled">Scheduled Offers Only</option>
              <option value="expired">Expired Offers Only</option>
              <option value="disabled">Disabled Offers Only</option>
              <option value="percentage">Percentage Disount (%)</option>
              <option value="fixed">Fixed Amount (₹)</option>
            </select>
          </div>

          {/* Sorting */}
          <div>
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              className="w-full py-2 px-3 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all bg-white text-slate-700 font-medium"
            >
              <option value="newest">Sort: Newest First</option>
              <option value="oldest">Sort: Oldest First</option>
              <option value="code_asc">Sort: Code A-Z</option>
              <option value="code_desc">Sort: Code Z-A</option>
              <option value="highest_discount">Sort: Highest Discount</option>
              <option value="lowest_discount">Sort: Lowest Discount</option>
              <option value="most_used">Sort: Most Used</option>
              <option value="ending_soon">Sort: Ending Soonest</option>
            </select>
          </div>
        </div>

        {/* Clear Filters Indicator */}
        {(debouncedSearch || statusFilter !== 'all' || sortBy !== 'newest') && (
          <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs">
            <span className="text-gray-500 font-medium">
              Filtered results ({pagination.total} matches)
            </span>
            <button
              onClick={() => {
                setSearchTerm('');
                setDebouncedSearch('');
                setStatusFilter('all');
                setSortBy('newest');
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              className="text-emerald-700 hover:underline font-bold"
            >
              Clear All Filters
            </button>
          </div>
        )}
      </div>

      {/* Main Table / Grid Content */}
      {loading ? (
        <AdminLoadingState message="Loading coupons catalog..." />
      ) : error ? (
        <AdminErrorState message={error} onRetry={fetchCoupons} />
      ) : coupons.length === 0 ? (
        <AdminEmptyState
          title="No coupons found"
          message={debouncedSearch || statusFilter !== 'all' ? "No promotional coupons match your search criteria." : "No coupons created yet."}
          actionText={debouncedSearch || statusFilter !== 'all' ? "Clear Search" : "Create Coupon"}
          onAction={() => {
            if (debouncedSearch || statusFilter !== 'all') {
              setSearchTerm('');
              setStatusFilter('all');
            } else {
              navigate('/admin/coupons/new');
            }
          }}
        />
      ) : (
        <div className="space-y-4">
          {/* Desktop Table View */}
          <div className="hidden md:block bg-white rounded-2xl border border-gray-200 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 text-slate-500 font-bold text-[11px] uppercase tracking-wider bg-slate-50/80">
                    <th className="p-3.5">Code & Description</th>
                    <th className="p-3.5">Discount</th>
                    <th className="p-3.5">Min. Order</th>
                    <th className="p-3.5">Validity Period</th>
                    <th className="p-3.5 text-center">Usage</th>
                    <th className="p-3.5 text-center">Status</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-xs">
                  {coupons.map((c) => (
                    <tr key={c._id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="p-3.5">
                        <div className="space-y-0.5">
                          <span className="font-mono font-black text-xs text-slate-900 bg-slate-100 px-2 py-0.5 rounded-md tracking-wider">
                            {c.code}
                          </span>
                          <p className="text-gray-500 font-medium line-clamp-1">{c.description || 'No description'}</p>
                          {c.firstOrderOnly && (
                            <span className="inline-block text-[9px] font-extrabold text-amber-800 bg-amber-100 px-1.5 py-0.2 rounded">
                              1st Order Only
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-3.5">
                        <span className="font-extrabold text-emerald-700 text-sm">
                          {c.discountType === 'PERCENTAGE' ? `${c.discountValue}% OFF` : `₹${c.discountValue} OFF`}
                        </span>
                        {c.discountType === 'PERCENTAGE' && c.maxDiscountAmount > 0 && (
                          <p className="text-[10px] text-gray-500">Max: ₹{c.maxDiscountAmount}</p>
                        )}
                      </td>
                      <td className="p-3.5 font-bold text-slate-800">
                        {c.minOrderAmount > 0 ? `₹${c.minOrderAmount}` : 'No Min.'}
                      </td>
                      <td className="p-3.5 text-gray-600 font-medium whitespace-nowrap">
                        <div className="space-y-0.5 text-[11px]">
                          <div>Start: {formatDate(c.startDate)}</div>
                          <div>End: {formatDate(c.expiryDate)}</div>
                        </div>
                      </td>
                      <td className="p-3.5 text-center whitespace-nowrap">
                        <span className="font-extrabold text-slate-900">{c.timesUsed || 0}</span>
                        <span className="text-gray-400 font-medium">
                          {c.usageLimit > 0 ? ` / ${c.usageLimit}` : ' (Unlimited)'}
                        </span>
                      </td>
                      <td className="p-3.5 text-center whitespace-nowrap">
                        {getStatusBadge(c.derivedStatus)}
                      </td>
                      <td className="p-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleToggleStatus(c)}
                            className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-colors ${
                              c.isActive
                                ? 'bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200'
                                : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                            }`}
                          >
                            {c.isActive ? 'Disable' : 'Enable'}
                          </button>
                          <button
                            onClick={() => navigate(`/admin/coupons/${c._id}/edit`)}
                            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                            title="Edit Coupon"
                          >
                            <FiEdit />
                          </button>
                          <button
                            onClick={() => setSelectedCoupon(c)}
                            className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors"
                            title="Delete / Deactivate Coupon"
                          >
                            <FiTrash2 />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Customer View (Compact Cards) */}
          <div className="block md:hidden space-y-3">
            {coupons.map((c) => (
              <div
                key={c._id}
                className="bg-white p-4 rounded-2xl border border-gray-200 shadow-2xs space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <span className="font-mono font-black text-sm text-slate-900 bg-slate-100 px-2.5 py-1 rounded-lg uppercase tracking-wider">
                      {c.code}
                    </span>
                    <p className="text-xs text-gray-600 font-medium">{c.description || 'No description'}</p>
                  </div>
                  <div>{getStatusBadge(c.derivedStatus)}</div>
                </div>

                <div className="grid grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-xs">
                  <div>
                    <span className="text-gray-400 font-medium text-[10px] block uppercase">Discount</span>
                    <span className="font-extrabold text-emerald-700">
                      {c.discountType === 'PERCENTAGE' ? `${c.discountValue}% OFF` : `₹${c.discountValue} OFF`}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 font-medium text-[10px] block uppercase">Min Order</span>
                    <span className="font-bold text-slate-800">{c.minOrderAmount > 0 ? `₹${c.minOrderAmount}` : 'None'}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 font-medium text-[10px] block uppercase">Used Count</span>
                    <span className="font-bold text-slate-800">{c.timesUsed || 0} {c.usageLimit > 0 ? `/ ${c.usageLimit}` : ''}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 font-medium text-[10px] block uppercase">Expires</span>
                    <span className="font-medium text-slate-700">{formatDate(c.expiryDate)}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-gray-100 text-xs">
                  <button
                    onClick={() => handleToggleStatus(c)}
                    className={`px-3 py-1.5 rounded-xl font-bold ${
                      c.isActive ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {c.isActive ? 'Disable' : 'Enable'}
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => navigate(`/admin/coupons/${c._id}/edit`)}
                      className="px-3 py-1.5 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-colors"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => setSelectedCoupon(c)}
                      className="p-2 text-rose-600 bg-rose-50 rounded-xl hover:bg-rose-100 transition-colors"
                    >
                      <FiTrash2 />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination Controls */}
          <div className="bg-white px-4 py-3 rounded-2xl border border-gray-200 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="text-gray-500 font-medium">
              Showing page <span className="font-bold text-slate-900">{pagination.page}</span> of{' '}
              <span className="font-bold text-slate-900">{pagination.totalPages}</span> ({pagination.total} total coupons)
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handlePageChange(pagination.page - 1)}
                disabled={pagination.page <= 1}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-gray-300 bg-white font-bold text-slate-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                <FiChevronLeft /> Previous
              </button>
              <button
                onClick={() => handlePageChange(pagination.page + 1)}
                disabled={pagination.page >= pagination.totalPages}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-gray-300 bg-white font-bold text-slate-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                Next <FiChevronRight />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete / Deactivate Confirmation Modal */}
      {selectedCoupon && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-gray-200 shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-800 flex items-center justify-center text-lg">
                  <FiAlertTriangle />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Delete Coupon '{selectedCoupon.code}'?
                  </h3>
                  <p className="text-xs text-gray-500 font-medium">{selectedCoupon.description || 'Promotional coupon'}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedCoupon(null)}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <FiX className="text-lg" />
              </button>
            </div>

            <div className="text-xs text-slate-600 space-y-2 bg-slate-50 p-3 rounded-2xl border border-slate-100">
              <p>
                If this coupon has already been used in historical customer orders, it will be <strong>deactivated</strong> instead of deleted to protect historical order data.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                onClick={() => setSelectedCoupon(null)}
                disabled={deleting}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-gray-100 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                disabled={deleting}
                className="px-4 py-2 rounded-xl text-xs font-extrabold text-white bg-rose-600 hover:bg-rose-700 transition-colors"
              >
                {deleting ? 'Processing...' : 'Confirm Delete / Deactivate'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
