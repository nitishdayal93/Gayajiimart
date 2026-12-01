import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import AdminStatCard from '../../components/admin/AdminStatCard';
import AdminLoadingState from '../../components/admin/AdminLoadingState';
import AdminErrorState from '../../components/admin/AdminErrorState';
import AdminEmptyState from '../../components/admin/AdminEmptyState';
import {
  FiImage,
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
  FiAlertTriangle,
  FiEye,
  FiExternalLink,
  FiAward,
  FiShoppingBag,
  FiArrowRight,
  FiSmartphone,
  FiMonitor
} from 'react-icons/fi';

export default function AdminBanners() {
  const navigate = useNavigate();

  const [banners, setBanners] = useState([]);
  const [summary, setSummary] = useState({
    totalBanners: 0,
    activeBanners: 0,
    scheduledBanners: 0,
    expiredBanners: 0,
    disabledBanners: 0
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
  const [placementFilter, setPlacementFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('display_order_asc');

  // Preview Modal State
  const [previewBanner, setPreviewBanner] = useState(null);
  const [previewMode, setPreviewMode] = useState('desktop'); // 'desktop' | 'mobile'

  // Delete Modal State
  const [selectedBanner, setSelectedBanner] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 400);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  const fetchBanners = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        search: debouncedSearch,
        placement: placementFilter,
        status: statusFilter,
        sort: sortBy
      };

      const res = await api.get('/admin/banners', { params });
      if (res.data.success) {
        setBanners(res.data.banners || []);
        if (res.data.summary) setSummary(res.data.summary);
        if (res.data.pagination) setPagination(res.data.pagination);
      }
    } catch (err) {
      console.error('Error fetching banners:', err);
      setError(err.response?.data?.message || 'Failed to load banners catalog');
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, debouncedSearch, placementFilter, statusFilter, sortBy]);

  useEffect(() => {
    fetchBanners();
  }, [fetchBanners]);

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= pagination.totalPages) {
      setPagination((prev) => ({ ...prev, page: newPage }));
    }
  };

  const handleToggleStatus = async (banner) => {
    try {
      const res = await api.patch(`/admin/banners/${banner._id}/status`);
      if (res.data.success) {
        fetchBanners();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error updating banner status');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!selectedBanner) return;
    try {
      setDeleting(true);
      const res = await api.delete(`/admin/banners/${selectedBanner._id}`);
      if (res.data.success) {
        setSelectedBanner(null);
        fetchBanners();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error deleting banner');
    } finally {
      setDeleting(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Always Eligible';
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
        title="Banners & Homepage Management"
        description="Manage homepage promo banners, hero sliders, and marketing placement."
      >
        <button
          onClick={() => navigate('/admin/banners/new')}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-md transition-all shrink-0"
        >
          <FiPlus className="text-sm" /> Create Banner
        </button>
      </AdminPageHeader>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <AdminStatCard
          label="Total Banners"
          value={summary.totalBanners}
          icon={FiImage}
          accent="blue"
        />
        <AdminStatCard
          label="Active"
          value={summary.activeBanners}
          icon={FiCheckCircle}
          accent="emerald"
        />
        <AdminStatCard
          label="Scheduled"
          value={summary.scheduledBanners}
          icon={FiClock}
          accent="amber"
        />
        <AdminStatCard
          label="Expired"
          value={summary.expiredBanners}
          icon={FiAlertCircle}
          accent="rose"
        />
        <AdminStatCard
          label="Disabled"
          value={summary.disabledBanners}
          icon={FiSlash}
          accent="slate"
        />
      </div>

      {/* Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-2xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          {/* Search */}
          <div className="relative">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
            <input
              type="text"
              placeholder="Search banner title, subtitle..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              className="w-full pl-9 pr-8 py-2 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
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

          {/* Placement Filter */}
          <div>
            <select
              value={placementFilter}
              onChange={(e) => {
                setPlacementFilter(e.target.value);
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              className="w-full py-2 px-3 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none bg-white text-slate-700 font-medium"
            >
              <option value="all">All Placements</option>
              <option value="HOME_HERO">Home Hero Banner</option>
              <option value="HOME_PROMOTION">Home Promotional Card</option>
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              className="w-full py-2 px-3 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none bg-white text-slate-700 font-medium"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="scheduled">Scheduled Only</option>
              <option value="expired">Expired Only</option>
              <option value="disabled">Disabled Only</option>
            </select>
          </div>

          {/* Sort */}
          <div>
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              className="w-full py-2 px-3 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none bg-white text-slate-700 font-medium"
            >
              <option value="display_order_asc">Sort: Display Order (Asc)</option>
              <option value="display_order_desc">Sort: Display Order (Desc)</option>
              <option value="newest">Sort: Newest Banners</option>
              <option value="oldest">Sort: Oldest Banners</option>
              <option value="title_asc">Sort: Title A-Z</option>
            </select>
          </div>
        </div>

        {(debouncedSearch || placementFilter !== 'all' || statusFilter !== 'all' || sortBy !== 'display_order_asc') && (
          <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs">
            <span className="text-gray-500 font-medium">Filtered results ({pagination.total} matches)</span>
            <button
              onClick={() => {
                setSearchTerm('');
                setDebouncedSearch('');
                setPlacementFilter('all');
                setStatusFilter('all');
                setSortBy('display_order_asc');
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              className="text-emerald-700 hover:underline font-bold"
            >
              Clear All Filters
            </button>
          </div>
        )}
      </div>

      {/* Main Content */}
      {loading ? (
        <AdminLoadingState message="Loading banner catalog..." />
      ) : error ? (
        <AdminErrorState message={error} onRetry={fetchBanners} />
      ) : banners.length === 0 ? (
        <AdminEmptyState
          title="No banners found"
          message={debouncedSearch || statusFilter !== 'all' ? "No banners match your criteria." : "No homepage banners created yet."}
          actionText={debouncedSearch || statusFilter !== 'all' ? "Clear Search" : "Create Banner"}
          onAction={() => {
            if (debouncedSearch || statusFilter !== 'all') {
              setSearchTerm('');
              setStatusFilter('all');
            } else {
              navigate('/admin/banners/new');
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
                    <th className="p-3.5">Banner Image</th>
                    <th className="p-3.5">Title & Subtitle</th>
                    <th className="p-3.5 text-center">Placement</th>
                    <th className="p-3.5 text-center">Display Order</th>
                    <th className="p-3.5">Schedule</th>
                    <th className="p-3.5 text-center">Status</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-xs">
                  {banners.map((b) => (
                    <tr key={b._id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="p-3.5">
                        <div className="w-24 h-14 rounded-xl overflow-hidden bg-slate-900 border border-gray-200 relative group shrink-0">
                          <img
                            src={b.desktopImage || b.image}
                            alt={b.imageAlt || b.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                        </div>
                      </td>
                      <td className="p-3.5">
                        <div className="space-y-0.5 max-w-xs">
                          <h3 className="font-extrabold text-slate-900 text-xs line-clamp-1">{b.title}</h3>
                          {b.subtitle && <p className="text-gray-500 font-medium text-[11px] line-clamp-1">{b.subtitle}</p>}
                          <div className="flex items-center gap-1.5 text-[10px] text-emerald-700 font-mono pt-0.5">
                            <span className="font-bold">CTA:</span> {b.ctaText || 'Shop Now'} ({b.ctaLink || b.targetUrl})
                          </div>
                        </div>
                      </td>
                      <td className="p-3.5 text-center">
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-800 font-extrabold text-[10px] rounded-md uppercase">
                          {b.placement || 'HOME_HERO'}
                        </span>
                      </td>
                      <td className="p-3.5 text-center">
                        <span className="font-mono font-black text-slate-900 text-xs bg-slate-100 px-2.5 py-1 rounded-lg">
                          #{b.displayOrder !== undefined ? b.displayOrder : b.order}
                        </span>
                      </td>
                      <td className="p-3.5 text-gray-600 font-medium whitespace-nowrap text-[11px]">
                        <div>Start: {formatDate(b.startDate)}</div>
                        <div>End: {formatDate(b.endDate)}</div>
                      </td>
                      <td className="p-3.5 text-center whitespace-nowrap">
                        {getStatusBadge(b.derivedStatus)}
                      </td>
                      <td className="p-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setPreviewBanner(b)}
                            className="p-1.5 text-slate-600 hover:text-emerald-700 hover:bg-slate-100 rounded-lg transition-colors"
                            title="Live Preview"
                          >
                            <FiEye />
                          </button>
                          <button
                            onClick={() => handleToggleStatus(b)}
                            className={`px-2 py-1 rounded-lg font-bold text-[10px] transition-colors ${
                              b.isActive
                                ? 'bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200'
                                : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                            }`}
                          >
                            {b.isActive ? 'Disable' : 'Enable'}
                          </button>
                          <button
                            onClick={() => navigate(`/admin/banners/${b._id}/edit`)}
                            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                            title="Edit Banner"
                          >
                            <FiEdit />
                          </button>
                          <button
                            onClick={() => setSelectedBanner(b)}
                            className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors"
                            title="Delete Banner"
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

          {/* Mobile View (Compact Cards) */}
          <div className="block md:hidden space-y-3">
            {banners.map((b) => (
              <div
                key={b._id}
                className="bg-white p-4 rounded-2xl border border-gray-200 shadow-2xs space-y-3"
              >
                <div className="relative h-28 rounded-xl overflow-hidden bg-slate-900 border border-gray-200">
                  <img
                    src={b.desktopImage || b.image}
                    alt={b.imageAlt || b.title}
                    className="w-full h-full object-cover opacity-80"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent p-3 flex flex-col justify-end text-white">
                    <span className="text-[10px] uppercase font-bold text-amber-300">
                      Order #{b.displayOrder !== undefined ? b.displayOrder : b.order} • {b.placement}
                    </span>
                    <h3 className="text-sm font-extrabold text-white truncate">{b.title}</h3>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-500 font-medium">Status: {getStatusBadge(b.derivedStatus)}</span>
                  <span className="text-gray-400 text-[11px]">Expires: {formatDate(b.endDate)}</span>
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-gray-100 text-xs">
                  <button
                    onClick={() => setPreviewBanner(b)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 text-slate-700 font-bold rounded-xl"
                  >
                    <FiEye /> Preview
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleToggleStatus(b)}
                      className={`px-3 py-1.5 rounded-xl font-bold ${
                        b.isActive ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {b.isActive ? 'Disable' : 'Enable'}
                    </button>
                    <button
                      onClick={() => navigate(`/admin/banners/${b._id}/edit`)}
                      className="px-3 py-1.5 bg-slate-900 text-white font-bold rounded-xl"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => setSelectedBanner(b)}
                      className="p-2 text-rose-600 bg-rose-50 rounded-xl"
                    >
                      <FiTrash2 />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          <div className="bg-white px-4 py-3 rounded-2xl border border-gray-200 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="text-gray-500 font-medium">
              Showing page <span className="font-bold text-slate-900">{pagination.page}</span> of{' '}
              <span className="font-bold text-slate-900">{pagination.totalPages}</span> ({pagination.total} total banners)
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

      {/* Live Preview Modal */}
      {previewBanner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-gray-200 shadow-2xl max-w-4xl w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  Live Customer Preview: {previewBanner.title}
                </h3>
                <p className="text-xs text-gray-500">Simulated customer homepage rendering</p>
              </div>

              <div className="flex items-center gap-2">
                <div className="bg-slate-100 p-1 rounded-xl flex items-center gap-1 text-xs">
                  <button
                    onClick={() => setPreviewMode('desktop')}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg font-bold transition-all ${
                      previewMode === 'desktop' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                    }`}
                  >
                    <FiMonitor /> Desktop
                  </button>
                  <button
                    onClick={() => setPreviewMode('mobile')}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg font-bold transition-all ${
                      previewMode === 'mobile' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                    }`}
                  >
                    <FiSmartphone /> Mobile
                  </button>
                </div>

                <button
                  onClick={() => setPreviewBanner(null)}
                  className="text-gray-400 hover:text-gray-600 p-1"
                >
                  <FiX className="text-xl" />
                </button>
              </div>
            </div>

            {/* Simulated Customer Hero Banner */}
            <div className="flex justify-center bg-slate-100 p-4 rounded-2xl overflow-hidden">
              <div className={`transition-all duration-300 ${previewMode === 'mobile' ? 'max-w-xs w-full' : 'w-full max-w-3xl'}`}>
                <div className="relative rounded-3xl overflow-hidden shadow-lg border border-gray-200 bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-900 text-white min-h-[300px] flex items-center">
                  <div className="absolute inset-0">
                    <img
                      src={previewMode === 'mobile' && previewBanner.mobileImage ? previewBanner.mobileImage : (previewBanner.desktopImage || previewBanner.image)}
                      alt={previewBanner.imageAlt || previewBanner.title}
                      className="w-full h-full object-cover opacity-30"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-emerald-950/95 via-emerald-900/85 to-transparent"></div>
                  </div>

                  <div className="relative z-10 p-6 sm:p-10 space-y-3">
                    <span className="inline-flex items-center gap-1.5 bg-amber-500/20 text-amber-300 border border-amber-500/30 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider">
                      <FiAward className="text-amber-400" /> Gaya, Bihar's #1 Express Marketplace
                    </span>

                    <h2 className="text-xl sm:text-3xl font-black tracking-tight leading-tight">
                      {previewBanner.title}
                    </h2>

                    {previewBanner.subtitle && (
                      <p className="text-xs sm:text-sm text-emerald-100 font-normal leading-relaxed">
                        {previewBanner.subtitle}
                      </p>
                    )}

                    <div className="flex flex-wrap gap-2 pt-2">
                      <button className="px-4 py-2 bg-amber-500 text-gray-950 font-bold rounded-xl shadow-sm flex items-center gap-1.5 text-xs">
                        <FiShoppingBag />
                        <span>{previewBanner.ctaText || 'Shop Now'}</span>
                        <FiArrowRight />
                      </button>

                      {previewBanner.secondaryCtaText && (
                        <button className="px-4 py-2 bg-white/10 text-white font-bold rounded-xl border border-white/20 text-xs">
                          {previewBanner.secondaryCtaText}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => setPreviewBanner(null)}
                className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-xl"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {selectedBanner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-gray-200 shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-800 flex items-center justify-center text-lg">
                  <FiAlertTriangle />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Delete Banner '{selectedBanner.title}'?
                  </h3>
                  <p className="text-xs text-gray-500 font-medium">{selectedBanner.placement}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedBanner(null)}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <FiX className="text-lg" />
              </button>
            </div>

            <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-2xl border border-slate-100">
              Are you sure you want to delete this promotional banner? This action cannot be undone.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                onClick={() => setSelectedBanner(null)}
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
                {deleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
