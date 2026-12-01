import { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import AdminStatCard from '../../components/admin/AdminStatCard';
import AdminLoadingState from '../../components/admin/AdminLoadingState';
import AdminErrorState from '../../components/admin/AdminErrorState';
import AdminEmptyState from '../../components/admin/AdminEmptyState';
import {
  FiStar,
  FiSearch,
  FiFilter,
  FiRefreshCw,
  FiCheckCircle,
  FiXCircle,
  FiClock,
  FiTrash2,
  FiEye,
  FiCheck,
  FiX,
  FiAlertCircle,
  FiChevronLeft,
  FiChevronRight,
  FiShield,
  FiShoppingBag,
  FiUser,
  FiCalendar,
  FiAlertTriangle
} from 'react-icons/fi';

export default function AdminReviews() {
  const [reviews, setReviews] = useState([]);
  const [summary, setSummary] = useState({
    totalReviews: 0,
    pendingReviews: 0,
    approvedReviews: 0,
    rejectedReviews: 0,
    averageRating: 4.5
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
  const [ratingFilter, setRatingFilter] = useState('all');
  const [verifiedFilter, setVerifiedFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  // Modals State
  const [selectedReview, setSelectedReview] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [rejectionReasonInput, setRejectionReasonInput] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 400);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  const fetchReviews = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        search: debouncedSearch,
        status: statusFilter,
        rating: ratingFilter,
        verified: verifiedFilter,
        sort: sortBy
      };

      const res = await api.get('/admin/reviews', { params });
      if (res.data.success) {
        setReviews(res.data.reviews || []);
        if (res.data.summary) setSummary(res.data.summary);
        if (res.data.pagination) setPagination(res.data.pagination);
      }
    } catch (err) {
      console.error('Error fetching reviews:', err);
      setError(err.response?.data?.message || 'Failed to load customer reviews');
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, debouncedSearch, statusFilter, ratingFilter, verifiedFilter, sortBy]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= pagination.totalPages) {
      setPagination((prev) => ({ ...prev, page: newPage }));
    }
  };

  const handleApprove = async (reviewId) => {
    try {
      setActionLoading(true);
      const res = await api.patch(`/admin/reviews/${reviewId}/approve`);
      if (res.data.success) {
        showToast('Review approved! Product rating recalculated.');
        if (showDetailModal) setShowDetailModal(false);
        fetchReviews();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to approve review');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async (reviewId) => {
    try {
      setActionLoading(true);
      const res = await api.patch(`/admin/reviews/${reviewId}/reject`, {
        moderationReason: rejectionReasonInput
      });
      if (res.data.success) {
        showToast('Review rejected and hidden from store.');
        if (showDetailModal) setShowDetailModal(false);
        setRejectionReasonInput('');
        fetchReviews();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to reject review');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedReview) return;
    try {
      setActionLoading(true);
      const res = await api.delete(`/admin/reviews/${selectedReview._id}`);
      if (res.data.success) {
        showToast('Review deleted cleanly.');
        setShowDeleteModal(false);
        setSelectedReview(null);
        fetchReviews();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete review');
    } finally {
      setActionLoading(false);
    }
  };

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3000);
  };

  const renderStars = (ratingNum) => {
    return (
      <div className="flex items-center gap-0.5 text-amber-400">
        {[1, 2, 3, 4, 5].map((star) => (
          <FiStar
            key={star}
            className={`w-3.5 h-3.5 ${
              star <= ratingNum ? 'fill-amber-400 text-amber-400' : 'text-slate-600'
            }`}
          />
        ))}
        <span className="ml-1 text-xs font-bold text-slate-200">{ratingNum}</span>
      </div>
    );
  };

  if (loading && reviews.length === 0) {
    return <AdminLoadingState message="Loading Gaya Jii Mart customer reviews & rating moderation..." />;
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <AdminPageHeader
        title="Customer Reviews & Ratings Moderation"
        description="Moderate customer product reviews, verify purchase status, approve/reject reviews, and maintain store rating integrity."
      />

      {/* Toast Notification */}
      {toastMsg && (
        <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 p-4 rounded-xl flex items-center gap-3 text-sm animate-fade-in">
          <FiCheckCircle className="w-5 h-5 shrink-0 text-emerald-400" />
          <p className="flex-1 font-semibold">{toastMsg}</p>
        </div>
      )}

      {/* Summary Metrics Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <AdminStatCard
          title="Total Reviews"
          value={summary.totalReviews}
          icon={FiStar}
          color="amber"
          subtitle="All submitted reviews"
        />
        <AdminStatCard
          title="Pending Moderation"
          value={summary.pendingReviews}
          icon={FiClock}
          color="amber"
          subtitle="Awaiting admin approval"
        />
        <AdminStatCard
          title="Approved Reviews"
          value={summary.approvedReviews}
          icon={FiCheckCircle}
          color="emerald"
          subtitle="Visible on product pages"
        />
        <AdminStatCard
          title="Average Store Rating"
          value={`⭐ ${summary.averageRating} / 5.0`}
          icon={FiStar}
          color="indigo"
          subtitle={`${summary.approvedReviews} approved ratings`}
        />
      </div>

      {/* Search, Filter & Sort Controls */}
      <div className="bg-white border border-gray-200 shadow-2xs rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          {/* Search Input */}
          <div className="relative flex-1">
            <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPagination((p) => ({ ...p, page: 1 }));
              }}
              placeholder="Search by Product name, Customer name/email, review text..."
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

          {/* Filters & Sorting Dropdowns */}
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
              <option value="all">All Moderation Status</option>
              <option value="PENDING">Pending Moderation</option>
              <option value="APPROVED">Approved Only</option>
              <option value="REJECTED">Rejected Only</option>
            </select>

            {/* Rating Filter */}
            <select
              value={ratingFilter}
              onChange={(e) => {
                setRatingFilter(e.target.value);
                setPagination((p) => ({ ...p, page: 1 }));
              }}
              className="bg-slate-50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:border-slate-900 focus:bg-white"
            >
              <option value="all">All Ratings</option>
              <option value="5">5 Stars</option>
              <option value="4">4 Stars</option>
              <option value="3">3 Stars</option>
              <option value="2">2 Stars</option>
              <option value="1">1 Star</option>
            </select>

            {/* Verified Filter */}
            <select
              value={verifiedFilter}
              onChange={(e) => {
                setVerifiedFilter(e.target.value);
                setPagination((p) => ({ ...p, page: 1 }));
              }}
              className="bg-slate-50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:border-slate-900 focus:bg-white"
            >
              <option value="all">All Buyers</option>
              <option value="verified">Verified Purchase Only</option>
              <option value="unverified">Unverified Only</option>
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
              <option value="rating_high">Rating: High to Low</option>
              <option value="rating_low">Rating: Low to High</option>
            </select>

            {/* Refresh Button */}
            <button
              onClick={fetchReviews}
              className="p-2.5 rounded-xl border border-gray-200 bg-slate-50 text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              title="Refresh reviews list"
            >
              <FiRefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <AdminErrorState
          title="Error Loading Customer Reviews"
          description={error}
          onRetry={fetchReviews}
        />
      )}

      {/* Empty State */}
      {!error && !loading && reviews.length === 0 && (
        <AdminEmptyState
          icon={FiStar}
          title="No Reviews Found"
          description={
            debouncedSearch || statusFilter !== 'all' || ratingFilter !== 'all'
              ? 'No customer reviews match your search or active filter criteria.'
              : 'No product reviews have been submitted by customers yet.'
          }
        />
      )}

      {/* Content Area: Table (Desktop) & Cards (Mobile) */}
      {!error && reviews.length > 0 && (
        <>
          {/* Desktop Table View */}
          <div className="hidden lg:block bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-950/60 border-b border-slate-800 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="py-3.5 px-4">Product</th>
                    <th className="py-3.5 px-4">Customer</th>
                    <th className="py-3.5 px-4">Rating</th>
                    <th className="py-3.5 px-4">Review Content</th>
                    <th className="py-3.5 px-4 text-center">Verified</th>
                    <th className="py-3.5 px-4 text-center">Status</th>
                    <th className="py-3.5 px-4 text-center">Date</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-xs">
                  {reviews.map((r) => {
                    const statusStr = String(r.status).toUpperCase();
                    const isApproved = statusStr === 'APPROVED';
                    const isRejected = statusStr === 'REJECTED' || statusStr === 'HIDDEN';

                    return (
                      <tr key={r._id} className="hover:bg-slate-800/40 transition-colors">
                        {/* Product Info */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            {r.product?.images?.[0] ? (
                              <img
                                src={r.product.images[0]}
                                alt={r.product.name}
                                className="w-9 h-9 object-cover rounded-lg bg-slate-950 shrink-0"
                              />
                            ) : (
                              <div className="w-9 h-9 rounded-lg bg-slate-950 flex items-center justify-center text-slate-500 shrink-0">
                                <FiShoppingBag className="w-4 h-4" />
                              </div>
                            )}
                            <div className="min-w-0 max-w-[180px]">
                              <span className="font-bold text-white block truncate" title={r.product?.name}>
                                {r.product?.name || 'Product'}
                              </span>
                              <span className="text-[10px] text-slate-400 block font-mono">
                                SKU: {r.product?.sku || 'N/A'}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Customer */}
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-slate-200 block">{r.userName || r.user?.name || 'Customer'}</span>
                          <span className="text-[10px] text-slate-400 block truncate max-w-[150px]">{r.user?.email || ''}</span>
                        </td>

                        {/* Rating */}
                        <td className="py-3.5 px-4">{renderStars(r.rating)}</td>

                        {/* Review Content */}
                        <td className="py-3.5 px-4 max-w-xs">
                          {r.title && <span className="font-bold text-amber-400 block text-xs truncate">{r.title}</span>}
                          <p className="text-slate-300 line-clamp-2 text-xs leading-relaxed">{r.comment}</p>
                        </td>

                        {/* Verified Purchase */}
                        <td className="py-3.5 px-4 text-center">
                          {r.isVerifiedPurchase ? (
                            <span className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 px-2 py-0.5 rounded-full text-[10px] font-bold">
                              Verified
                            </span>
                          ) : (
                            <span className="text-slate-500 text-[10px]">Unverified</span>
                          )}
                        </td>

                        {/* Status Badge */}
                        <td className="py-3.5 px-4 text-center">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold border ${
                              isApproved
                                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                                : isRejected
                                ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                                : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                            }`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${isApproved ? 'bg-emerald-400' : isRejected ? 'bg-rose-400' : 'bg-amber-400'}`} />
                            <span>{statusStr}</span>
                          </span>
                        </td>

                        {/* Date */}
                        <td className="py-3.5 px-4 text-center text-slate-400 text-[11px]">
                          {new Date(r.createdAt).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric'
                          })}
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-right space-x-1">
                          <button
                            onClick={() => {
                              setSelectedReview(r);
                              setShowDetailModal(true);
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                            title="View Review Details & Moderate"
                          >
                            <FiEye className="w-4 h-4" />
                          </button>

                          {!isApproved && (
                            <button
                              onClick={() => handleApprove(r._id)}
                              disabled={actionLoading}
                              className="p-1.5 rounded-lg text-emerald-400 hover:bg-emerald-500/10 transition-colors"
                              title="Approve Review"
                            >
                              <FiCheck className="w-4 h-4" />
                            </button>
                          )}

                          {!isRejected && (
                            <button
                              onClick={() => {
                                setSelectedReview(r);
                                setRejectionReasonInput('');
                                setShowDetailModal(true);
                              }}
                              disabled={actionLoading}
                              className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10 transition-colors"
                              title="Reject Review"
                            >
                              <FiX className="w-4 h-4" />
                            </button>
                          )}

                          <button
                            onClick={() => {
                              setSelectedReview(r);
                              setShowDeleteModal(true);
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                            title="Delete Review"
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

          {/* Mobile Cards View (< 1024px) */}
          <div className="lg:hidden space-y-3">
            {reviews.map((r) => {
              const statusStr = String(r.status).toUpperCase();
              const isApproved = statusStr === 'APPROVED';
              const isRejected = statusStr === 'REJECTED' || statusStr === 'HIDDEN';

              return (
                <div
                  key={r._id}
                  className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {r.product?.images?.[0] ? (
                        <img
                          src={r.product.images[0]}
                          alt={r.product.name}
                          className="w-10 h-10 object-cover rounded-lg bg-slate-950 shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-slate-950 flex items-center justify-center text-slate-500 shrink-0">
                          <FiShoppingBag className="w-4 h-4" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <h4 className="text-xs font-bold text-white truncate">{r.product?.name || 'Product'}</h4>
                        <span className="text-[10px] text-slate-400 block">{r.userName || r.user?.name}</span>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border shrink-0 ${
                        isApproved
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                          : isRejected
                          ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                          : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                      }`}
                    >
                      <span>{statusStr}</span>
                    </span>
                  </div>

                  {/* Rating & Review comment preview */}
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800/80 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      {renderStars(r.rating)}
                      {r.isVerifiedPurchase && (
                        <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                          Verified Buyer
                        </span>
                      )}
                    </div>
                    {r.title && <p className="font-bold text-amber-400 text-xs">{r.title}</p>}
                    <p className="text-slate-300 text-xs line-clamp-3 leading-relaxed">{r.comment}</p>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-800/60">
                    <button
                      onClick={() => {
                        setSelectedReview(r);
                        setShowDetailModal(true);
                      }}
                      className="px-3 py-1.5 rounded-lg border border-slate-700 text-slate-300 text-xs font-bold flex items-center gap-1 hover:bg-slate-800"
                    >
                      <FiEye className="w-3.5 h-3.5" />
                      <span>Details</span>
                    </button>

                    {!isApproved && (
                      <button
                        onClick={() => handleApprove(r._id)}
                        disabled={actionLoading}
                        className="px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold flex items-center gap-1 hover:bg-emerald-500/20"
                      >
                        <FiCheck className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>
                    )}

                    {!isRejected && (
                      <button
                        onClick={() => {
                          setSelectedReview(r);
                          setRejectionReasonInput('');
                          setShowDetailModal(true);
                        }}
                        disabled={actionLoading}
                        className="px-3 py-1.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-bold flex items-center gap-1 hover:bg-rose-500/20"
                      >
                        <FiX className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-4 rounded-2xl">
              <div className="text-xs text-slate-400">
                Showing <span className="font-bold text-white">{(pagination.page - 1) * pagination.limit + 1}</span> to{' '}
                <span className="font-bold text-white">
                  {Math.min(pagination.page * pagination.limit, pagination.total)}
                </span>{' '}
                of <span className="font-bold text-white">{pagination.total}</span> reviews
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

      {/* MODERATION & DETAIL MODAL */}
      {showDetailModal && selectedReview && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full p-6 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
                  <FiStar className="w-5 h-5 fill-amber-400 text-amber-400" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Review Detail & Moderation</h3>
                  <p className="text-xs text-slate-400">
                    Status: <span className="font-bold text-white">{String(selectedReview.status).toUpperCase()}</span>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowDetailModal(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>

            {/* Product & Customer Context Box */}
            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-950 p-3 rounded-xl border border-slate-800">
              <div>
                <span className="text-[10px] text-slate-400 block font-semibold">Product Name</span>
                <span className="font-bold text-white block">{selectedReview.product?.name || 'Product'}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block font-semibold">Customer Name</span>
                <span className="font-bold text-white block">{selectedReview.userName || selectedReview.user?.name}</span>
                <span className="text-[10px] text-slate-400">{selectedReview.user?.email}</span>
              </div>
            </div>

            {/* Review Content */}
            <div className="space-y-2 bg-slate-950 p-4 rounded-xl border border-slate-800">
              <div className="flex items-center justify-between">
                {renderStars(selectedReview.rating)}
                {selectedReview.isVerifiedPurchase && (
                  <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                    Verified Buyer
                  </span>
                )}
              </div>

              {selectedReview.title && (
                <h4 className="text-sm font-bold text-amber-400">{selectedReview.title}</h4>
              )}

              <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-wrap">
                {selectedReview.comment}
              </p>

              {/* Review Images if present */}
              {selectedReview.images && selectedReview.images.length > 0 && (
                <div className="pt-2">
                  <span className="text-[10px] text-slate-400 block font-semibold mb-1">Attached Customer Photos</span>
                  <div className="flex flex-wrap gap-2">
                    {selectedReview.images.map((img, idx) => (
                      <img
                        key={idx}
                        src={img}
                        alt="Review upload"
                        className="w-16 h-16 object-cover rounded-lg border border-slate-800"
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Moderation Rejection Reason Input */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-300">
                Moderation Note / Rejection Reason (Required if rejecting)
              </label>
              <textarea
                value={rejectionReasonInput}
                onChange={(e) => setRejectionReasonInput(e.target.value)}
                placeholder="e.g. Abusive language / Spam / Irrelevant content / Policy violation"
                rows={2}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setShowDetailModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-700 text-slate-300 text-xs font-bold hover:bg-slate-800"
              >
                Close
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleReject(selectedReview._id)}
                  disabled={actionLoading}
                  className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-extrabold flex items-center gap-1.5 disabled:opacity-50"
                >
                  <FiXCircle className="w-4 h-4" />
                  <span>Reject Review</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleApprove(selectedReview._id)}
                  disabled={actionLoading}
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 disabled:opacity-50"
                >
                  <FiCheckCircle className="w-4 h-4 text-slate-950" />
                  <span>Approve Review</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {showDeleteModal && selectedReview && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-400">
              <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center font-bold">
                <FiAlertTriangle className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-white">Delete Customer Review?</h3>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Are you sure you want to delete this review by <span className="font-bold text-white">{selectedReview.userName}</span>?
              The product average rating and review count will be automatically recalculated.
            </p>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
              <button
                onClick={() => {
                  setShowDeleteModal(false);
                  setSelectedReview(null);
                }}
                className="px-4 py-2 rounded-xl border border-slate-700 text-slate-300 text-xs font-bold hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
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
