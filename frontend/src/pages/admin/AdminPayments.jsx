import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import AdminStatCard from '../../components/admin/AdminStatCard';
import AdminLoadingState from '../../components/admin/AdminLoadingState';
import AdminErrorState from '../../components/admin/AdminErrorState';
import AdminEmptyState from '../../components/admin/AdminEmptyState';
import {
  FiCreditCard,
  FiSearch,
  FiFilter,
  FiRefreshCw,
  FiDollarSign,
  FiCheckCircle,
  FiClock,
  FiAlertCircle,
  FiCornerUpLeft,
  FiEye,
  FiChevronLeft,
  FiChevronRight,
  FiX,
  FiAlertTriangle,
  FiShield,
  FiUser,
  FiCalendar
} from 'react-icons/fi';

export default function AdminPayments() {
  const navigate = useNavigate();

  const [payments, setPayments] = useState([]);
  const [summary, setSummary] = useState({
    totalPayments: 0,
    capturedPayments: 0,
    pendingPayments: 0,
    failedPayments: 0,
    totalRefundedAmount: 0,
    partiallyRefundedCount: 0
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
  const [methodFilter, setMethodFilter] = useState('all');
  const [refundStatusFilter, setRefundStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  // Modals State
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showRefundModal, setShowRefundModal] = useState(false);

  // Refund Form State inside Modal
  const [refundType, setRefundType] = useState('FULL'); // 'FULL' or 'PARTIAL'
  const [refundAmountInput, setRefundAmountInput] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [refundSubmitting, setRefundSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');
  const [modalSuccess, setModalSuccess] = useState('');

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 400);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  const fetchPayments = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        search: debouncedSearch,
        status: statusFilter,
        method: methodFilter,
        refundStatus: refundStatusFilter,
        sort: sortBy
      };

      const res = await api.get('/admin/payments', { params });
      if (res.data.success) {
        setPayments(res.data.payments || []);
        if (res.data.summary) setSummary(res.data.summary);
        if (res.data.pagination) setPagination(res.data.pagination);
      }
    } catch (err) {
      console.error('Error fetching payments:', err);
      setError(err.response?.data?.message || 'Failed to load payment transactions');
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, debouncedSearch, statusFilter, methodFilter, refundStatusFilter, sortBy]);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= pagination.totalPages) {
      setPagination((prev) => ({ ...prev, page: newPage }));
    }
  };

  const openRefundModal = (payment) => {
    setSelectedPayment(payment);
    const maxRefundable = Math.max(0, payment.amount - (payment.refundedAmount || 0));
    setRefundType('FULL');
    setRefundAmountInput(String(maxRefundable));
    setRefundReason('');
    setModalError('');
    setModalSuccess('');
    setShowRefundModal(true);
  };

  const openDetailModal = (payment) => {
    setSelectedPayment(payment);
    setShowDetailModal(true);
  };

  const handleProcessRefund = async (e) => {
    e.preventDefault();
    if (!selectedPayment) return;

    setModalError('');
    setModalSuccess('');

    const maxRefundable = Math.max(0, selectedPayment.amount - (selectedPayment.refundedAmount || 0));
    const amountToRefund = refundType === 'FULL' ? maxRefundable : Number(refundAmountInput);

    if (isNaN(amountToRefund) || amountToRefund <= 0) {
      setModalError('Please enter a valid refund amount greater than zero.');
      return;
    }

    if (amountToRefund > maxRefundable) {
      setModalError(`Refund amount (₹${amountToRefund}) cannot exceed remaining refundable balance (₹${maxRefundable}).`);
      return;
    }

    try {
      setRefundSubmitting(true);
      const res = await api.post(`/admin/payments/${selectedPayment._id}/refund`, {
        amount: amountToRefund,
        reason: refundReason
      });

      if (res.data.success) {
        setModalSuccess(res.data.message || 'Refund processed successfully!');
        setTimeout(() => {
          setShowRefundModal(false);
          setSelectedPayment(null);
          fetchPayments();
        }, 1500);
      }
    } catch (err) {
      console.error('Refund processing error:', err);
      setModalError(err.response?.data?.message || 'Failed to process refund.');
    } finally {
      setRefundSubmitting(false);
    }
  };

  if (loading && payments.length === 0) {
    return <AdminLoadingState message="Loading Gaya Jii Mart payment transactions & refunds..." />;
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <AdminPageHeader
        title="Payments & Refund Management"
        description="Inspect customer transaction records, gateway payment identifiers, payment statuses, and safely process full or partial refunds."
      />

      {/* Metric Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <AdminStatCard
          title="Total Transactions"
          value={summary.totalPayments}
          icon={FiCreditCard}
          color="amber"
          subtitle="All payment records"
        />
        <AdminStatCard
          title="Captured / Paid"
          value={summary.capturedPayments}
          icon={FiCheckCircle}
          color="emerald"
          subtitle="Successful payments"
        />
        <AdminStatCard
          title="Pending / Unpaid"
          value={summary.pendingPayments}
          icon={FiClock}
          color="amber"
          subtitle="Awaiting capture or COD"
        />
        <AdminStatCard
          title="Total Refunded"
          value={`₹${summary.totalRefundedAmount.toLocaleString('en-IN')}`}
          icon={FiCornerUpLeft}
          color="rose"
          subtitle={`${summary.partiallyRefundedCount} partial refunds`}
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
              placeholder="Search by Order ID, Transaction ID, Gateway Payment ID, Customer..."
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
            {/* Payment Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPagination((p) => ({ ...p, page: 1 }));
              }}
              className="bg-slate-50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:border-slate-900 focus:bg-white"
            >
              <option value="all">All Payment Status</option>
              <option value="Captured">Captured / Success</option>
              <option value="Pending">Pending</option>
              <option value="Failed">Failed</option>
              <option value="Refunded">Refunded</option>
              <option value="Partially Refunded">Partially Refunded</option>
            </select>

            {/* Payment Method Filter */}
            <select
              value={methodFilter}
              onChange={(e) => {
                setMethodFilter(e.target.value);
                setPagination((p) => ({ ...p, page: 1 }));
              }}
              className="bg-slate-50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:border-slate-900 focus:bg-white"
            >
              <option value="all">All Methods</option>
              <option value="COD">COD (Cash on Delivery)</option>
              <option value="RAZORPAY">Razorpay / Online</option>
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
              <option value="amount_high">Amount: High to Low</option>
              <option value="amount_low">Amount: Low to High</option>
              <option value="status">Status</option>
            </select>

            {/* Refresh */}
            <button
              onClick={fetchPayments}
              className="p-2.5 rounded-xl border border-gray-200 bg-slate-50 text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              title="Refresh payments list"
            >
              <FiRefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <AdminErrorState
          title="Error Loading Payment Transactions"
          description={error}
          onRetry={fetchPayments}
        />
      )}

      {/* Empty State */}
      {!error && !loading && payments.length === 0 && (
        <AdminEmptyState
          icon={FiCreditCard}
          title="No Payment Transactions Found"
          description={
            debouncedSearch || statusFilter !== 'all' || methodFilter !== 'all'
              ? 'No transactions match your search query or active filter criteria.'
              : 'No payment transactions have been recorded yet.'
          }
        />
      )}

      {/* Content Area: Table (Desktop) & Cards (Mobile) */}
      {!error && payments.length > 0 && (
        <>
          {/* Desktop Table View */}
          <div className="hidden lg:block bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-950/60 border-b border-slate-800 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="py-3.5 px-4">Txn / Gateway ID</th>
                    <th className="py-3.5 px-4">Order ID</th>
                    <th className="py-3.5 px-4">Customer</th>
                    <th className="py-3.5 px-4 text-right">Amount</th>
                    <th className="py-3.5 px-4 text-center">Method</th>
                    <th className="py-3.5 px-4 text-center">Payment Status</th>
                    <th className="py-3.5 px-4 text-center">Refund Status</th>
                    <th className="py-3.5 px-4 text-center">Date</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-xs">
                  {payments.map((p) => {
                    const isPaid = ['Success', 'Captured', 'Paid'].includes(p.paymentStatus) || p.captured;
                    const maxRefundable = Math.max(0, p.amount - (p.refundedAmount || 0));
                    const canRefund = isPaid && maxRefundable > 0;

                    return (
                      <tr key={p._id} className="hover:bg-slate-800/40 transition-colors">
                        {/* Transaction ID */}
                        <td className="py-3.5 px-4">
                          <span className="font-mono font-bold text-slate-200 block truncate max-w-[140px]" title={p.transactionId}>
                            {p.transactionId}
                          </span>
                          {p.gatewayPaymentId && p.gatewayPaymentId !== p.transactionId && (
                            <span className="font-mono text-[10px] text-slate-500 block truncate max-w-[140px]">
                              RZP: {p.gatewayPaymentId}
                            </span>
                          )}
                        </td>

                        {/* Order ID */}
                        <td className="py-3.5 px-4">
                          <span
                            onClick={() => p.order?._id && navigate(`/admin/orders/${p.order._id}`)}
                            className="font-mono font-extrabold text-amber-400 cursor-pointer hover:underline"
                          >
                            #{p.order?.orderId || 'N/A'}
                          </span>
                        </td>

                        {/* Customer */}
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-white block">{p.user?.name || 'Customer'}</span>
                          <span className="text-[10px] text-slate-400 block truncate max-w-[160px]">{p.user?.email || ''}</span>
                        </td>

                        {/* Amount */}
                        <td className="py-3.5 px-4 text-right font-black text-slate-100 text-sm">
                          ₹{p.amount.toLocaleString('en-IN')}
                        </td>

                        {/* Method */}
                        <td className="py-3.5 px-4 text-center">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase border ${
                              p.paymentMethod === 'RAZORPAY' || p.paymentMethod === 'ONLINE'
                                ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400'
                                : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                            }`}
                          >
                            {p.paymentMethod}
                          </span>
                        </td>

                        {/* Payment Status Badge */}
                        <td className="py-3.5 px-4 text-center">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                              isPaid
                                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                                : p.paymentStatus === 'Failed'
                                ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                                : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                            }`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${isPaid ? 'bg-emerald-400' : p.paymentStatus === 'Failed' ? 'bg-rose-400' : 'bg-amber-400'}`} />
                            <span>{p.paymentStatus}</span>
                          </span>
                        </td>

                        {/* Refund Status */}
                        <td className="py-3.5 px-4 text-center">
                          {p.refundedAmount > 0 ? (
                            <div>
                              <span className="bg-rose-500/10 border border-rose-500/30 text-rose-400 px-2 py-0.5 rounded-full text-[10px] font-bold">
                                {p.refundStatus === 'REFUNDED' ? 'Fully Refunded' : 'Partially Refunded'}
                              </span>
                              <span className="text-[10px] text-rose-400 block mt-0.5 font-mono">
                                ₹{p.refundedAmount}
                              </span>
                            </div>
                          ) : (
                            <span className="text-slate-500 text-[11px]">None</span>
                          )}
                        </td>

                        {/* Date */}
                        <td className="py-3.5 px-4 text-center text-slate-400 text-[11px]">
                          {new Date(p.createdAt).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric'
                          })}
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-right space-x-1">
                          <button
                            onClick={() => openDetailModal(p)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                            title="View Transaction Detail"
                          >
                            <FiEye className="w-4 h-4" />
                          </button>
                          {canRefund && (
                            <button
                              onClick={() => openRefundModal(p)}
                              className="px-2.5 py-1 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 hover:bg-rose-500/20 text-xs font-bold transition-colors inline-flex items-center gap-1"
                              title="Process Refund"
                            >
                              <FiCornerUpLeft className="w-3.5 h-3.5" />
                              <span>Refund</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card List View (< 1024px) */}
          <div className="lg:hidden space-y-3">
            {payments.map((p) => {
              const isPaid = ['Success', 'Captured', 'Paid'].includes(p.paymentStatus) || p.captured;
              const maxRefundable = Math.max(0, p.amount - (p.refundedAmount || 0));
              const canRefund = isPaid && maxRefundable > 0;

              return (
                <div
                  key={p._id}
                  className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="font-mono text-xs font-extrabold text-amber-400 block">
                        Order #{p.order?.orderId || 'N/A'}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400 block truncate max-w-[200px]">
                        Txn: {p.transactionId}
                      </span>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${
                        isPaid
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                          : p.paymentStatus === 'Failed'
                          ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                          : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                      }`}
                    >
                      <span>{p.paymentStatus}</span>
                    </span>
                  </div>

                  {/* Customer info & Amount */}
                  <div className="grid grid-cols-2 gap-2 text-xs bg-slate-950 p-2.5 rounded-xl border border-slate-800/80">
                    <div>
                      <span className="text-[10px] text-slate-400 block font-semibold">Customer</span>
                      <span className="font-bold text-white truncate block">{p.user?.name || 'Customer'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block font-semibold">Paid Amount</span>
                      <span className="font-extrabold text-white">₹{p.amount.toLocaleString('en-IN')}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block font-semibold">Method</span>
                      <span className="font-bold text-amber-400 uppercase">{p.paymentMethod}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block font-semibold">Refunded</span>
                      <span className="font-bold text-rose-400">
                        {p.refundedAmount > 0 ? `₹${p.refundedAmount}` : 'None'}
                      </span>
                    </div>
                  </div>

                  {/* Mobile Actions */}
                  <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-800/60">
                    <button
                      onClick={() => openDetailModal(p)}
                      className="px-3 py-1.5 rounded-lg border border-slate-700 text-slate-300 text-xs font-bold flex items-center gap-1 hover:bg-slate-800"
                    >
                      <FiEye className="w-3.5 h-3.5" />
                      <span>Details</span>
                    </button>

                    {canRefund && (
                      <button
                        onClick={() => openRefundModal(p)}
                        className="px-3 py-1.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-bold flex items-center gap-1 hover:bg-rose-500/20"
                      >
                        <FiCornerUpLeft className="w-3.5 h-3.5" />
                        <span>Refund</span>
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
                of <span className="font-bold text-white">{pagination.total}</span> transaction records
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

      {/* REFUND MODAL */}
      {showRefundModal && selectedPayment && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center font-bold">
                  <FiCornerUpLeft className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Process Refund</h3>
                  <p className="text-xs text-slate-400">
                    Order #{selectedPayment.order?.orderId || 'N/A'} (Txn: {selectedPayment.transactionId})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowRefundModal(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>

            {/* Refund Financial Summary Box */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Total Paid Amount:</span>
                <span className="font-extrabold text-white">₹{selectedPayment.amount.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Already Refunded:</span>
                <span className="font-extrabold text-rose-400">₹{selectedPayment.refundedAmount || 0}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-800">
                <span className="text-slate-300 font-bold">Remaining Refundable:</span>
                <span className="font-black text-emerald-400 text-sm">
                  ₹{(selectedPayment.amount - (selectedPayment.refundedAmount || 0)).toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {/* Error / Success Alerts inside Modal */}
            {modalError && (
              <div className="bg-rose-500/10 border border-rose-500/30 text-rose-400 p-3 rounded-xl flex items-center gap-2 text-xs">
                <FiAlertCircle className="w-4 h-4 shrink-0" />
                <p>{modalError}</p>
              </div>
            )}

            {modalSuccess && (
              <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 p-3 rounded-xl flex items-center gap-2 text-xs">
                <FiCheckCircle className="w-4 h-4 shrink-0" />
                <p>{modalSuccess}</p>
              </div>
            )}

            {/* Refund Form */}
            <form onSubmit={handleProcessRefund} className="space-y-4">
              {/* Type Selection */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Refund Type</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setRefundType('FULL');
                      setRefundAmountInput(String(selectedPayment.amount - (selectedPayment.refundedAmount || 0)));
                    }}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-colors ${
                      refundType === 'FULL'
                        ? 'bg-rose-500/10 border-rose-500/40 text-rose-400'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    Full Refund (₹{selectedPayment.amount - (selectedPayment.refundedAmount || 0)})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRefundType('PARTIAL');
                      setRefundAmountInput('');
                    }}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-colors ${
                      refundType === 'PARTIAL'
                        ? 'bg-rose-500/10 border-rose-500/40 text-rose-400'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    Partial Refund
                  </button>
                </div>
              </div>

              {/* Partial Refund Amount Input */}
              {refundType === 'PARTIAL' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Refund Amount (₹) <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="number"
                    value={refundAmountInput}
                    onChange={(e) => setRefundAmountInput(e.target.value)}
                    max={selectedPayment.amount - (selectedPayment.refundedAmount || 0)}
                    min={1}
                    step={1}
                    placeholder="Enter partial amount"
                    required
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-rose-500"
                  />
                </div>
              )}

              {/* Refund Reason */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Reason for Refund</label>
                <textarea
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  placeholder="e.g. Customer cancellation / Product unavailable / Order damaged"
                  rows={2}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-rose-500"
                />
              </div>

              {/* Submit Actions */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowRefundModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-700 text-slate-300 text-xs font-bold hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={refundSubmitting}
                  className="px-5 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-extrabold flex items-center gap-2 shadow-sm disabled:opacity-50"
                >
                  <FiCornerUpLeft className="w-4 h-4" />
                  <span>{refundSubmitting ? 'Processing...' : 'Confirm Refund'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DETAIL MODAL */}
      {showDetailModal && selectedPayment && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full p-6 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
                  <FiCreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Payment Transaction Detail</h3>
                  <p className="text-xs text-slate-400">Txn ID: {selectedPayment.transactionId}</p>
                </div>
              </div>
              <button
                onClick={() => setShowDetailModal(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>

            {/* Grid details */}
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1">
                <span className="text-[10px] text-slate-400 block font-semibold">Order ID</span>
                <span className="font-mono font-extrabold text-amber-400 text-sm">
                  #{selectedPayment.order?.orderId || 'N/A'}
                </span>
              </div>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1">
                <span className="text-[10px] text-slate-400 block font-semibold">Customer</span>
                <span className="font-bold text-white block">{selectedPayment.user?.name || 'Customer'}</span>
                <span className="text-[10px] text-slate-400 block">{selectedPayment.user?.email || ''}</span>
              </div>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1">
                <span className="text-[10px] text-slate-400 block font-semibold">Payment Method & Status</span>
                <span className="font-bold text-white block uppercase">{selectedPayment.paymentMethod}</span>
                <span className="text-[11px] font-bold text-emerald-400 block">{selectedPayment.paymentStatus}</span>
              </div>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1">
                <span className="text-[10px] text-slate-400 block font-semibold">Amount & Refund</span>
                <span className="font-extrabold text-white text-sm">₹{selectedPayment.amount.toLocaleString('en-IN')}</span>
                <span className="text-[11px] font-bold text-rose-400 block">
                  Refunded: ₹{selectedPayment.refundedAmount || 0}
                </span>
              </div>
            </div>

            {/* Gateway Identifiers */}
            {(selectedPayment.gatewayOrderId || selectedPayment.gatewayPaymentId) && (
              <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2 text-xs">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Gateway Identifiers</h4>
                <div className="font-mono text-[11px] space-y-1 text-slate-400">
                  <p>Gateway Order ID: <span className="text-slate-200">{selectedPayment.gatewayOrderId || 'N/A'}</span></p>
                  <p>Gateway Payment ID: <span className="text-slate-200">{selectedPayment.gatewayPaymentId || 'N/A'}</span></p>
                </div>
              </div>
            )}

            {/* Refund History Log */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Refund History</h4>
              {selectedPayment.refundHistory && selectedPayment.refundHistory.length > 0 ? (
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {selectedPayment.refundHistory.map((rh, idx) => (
                    <div key={idx} className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-xs flex justify-between items-center">
                      <div>
                        <span className="font-bold text-rose-400 block">₹{rh.amount} Refunded</span>
                        <span className="text-[10px] text-slate-400 block">{rh.reason || 'No reason specified'}</span>
                        <span className="text-[10px] text-slate-500 font-mono block">ID: {rh.refundId}</span>
                      </div>
                      <span className="text-[10px] text-slate-400">
                        {new Date(rh.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 italic">No refunds recorded for this transaction.</p>
              )}
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-800">
              <button
                onClick={() => setShowDetailModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-700 text-slate-300 text-xs font-bold hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
