import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../../services/api';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import AdminStatCard from '../../components/admin/AdminStatCard';
import AdminLoadingState from '../../components/admin/AdminLoadingState';
import AdminErrorState from '../../components/admin/AdminErrorState';
import AdminEmptyState from '../../components/admin/AdminEmptyState';
import {
  FiBox,
  FiClock,
  FiTruck,
  FiCheckCircle,
  FiXCircle,
  FiSearch,
  FiRefreshCw,
  FiChevronLeft,
  FiChevronRight,
  FiEye,
  FiDollarSign,
  FiX,
  FiFilter
} from 'react-icons/fi';

export default function AdminOrders() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // State
  const [orders, setOrders] = useState([]);
  const [summary, setSummary] = useState({
    totalOrdersCount: 0,
    pendingOrdersCount: 0,
    confirmedOrdersCount: 0,
    processingOrdersCount: 0,
    outForDeliveryOrdersCount: 0,
    deliveredOrdersCount: 0,
    cancelledOrdersCount: 0,
    paidOrdersCount: 0,
    pendingPaymentCount: 0
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Search & Filter State
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || 'all');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('all');
  const [sort, setSort] = useState('newest');

  // Pagination State
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 400);
    return () => clearTimeout(handler);
  }, [search]);

  // Sync searchParam status if URL changes
  useEffect(() => {
    const paramStatus = searchParams.get('status');
    if (paramStatus) {
      setStatusFilter(paramStatus);
    }
  }, [searchParams]);

  // Fetch Orders
  useEffect(() => {
    fetchOrders();
  }, [debouncedSearch, statusFilter, paymentStatusFilter, sort, page]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams({
        page,
        limit: 12,
        sort,
      });

      if (debouncedSearch.trim()) params.append('search', debouncedSearch.trim());
      if (statusFilter !== 'all') params.append('status', statusFilter);
      if (paymentStatusFilter !== 'all') params.append('paymentStatus', paymentStatusFilter);

      const res = await api.get(`/orders/admin/all?${params.toString()}`);

      if (res.data.success) {
        setOrders(res.data.orders || []);
        setTotalPages(res.data.pages || 1);
        setTotalCount(res.data.total || 0);
        if (res.data.summary) setSummary(res.data.summary);
      } else {
        setError(res.data.message || 'Failed to load customer orders');
      }
    } catch (err) {
      console.error('fetchOrders Error:', err);
      setError('Unable to load orders. Please check backend connection.');
    } finally {
      setLoading(false);
    }
  };

  // Reset Filters
  const handleResetFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    setStatusFilter('all');
    setPaymentStatusFilter('all');
    setSort('newest');
    setPage(1);
  };

  const isFilterActive =
    search !== '' ||
    statusFilter !== 'all' ||
    paymentStatusFilter !== 'all' ||
    sort !== 'newest';

  return (
    <div className="space-y-6 pb-12">
      {/* 1. Header */}
      <AdminPageHeader
        title="Orders Management"
        description="View customer orders, verify payments, update fulfillment status & view detailed invoices."
      />

      {/* 2. Top Summary Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <AdminStatCard
          label="Total Orders"
          value={summary.totalOrdersCount || 0}
          icon={FiBox}
          accent="slate"
        />
        <AdminStatCard
          label="Needs Attention"
          value={(summary.pendingOrdersCount || 0) + (summary.processingOrdersCount || 0)}
          icon={FiClock}
          accent="amber"
          note="Pending & Processing"
          onClick={() => {
            setStatusFilter('Pending');
            setPage(1);
          }}
        />
        <AdminStatCard
          label="Out for Delivery"
          value={summary.outForDeliveryOrdersCount || 0}
          icon={FiTruck}
          accent="blue"
          onClick={() => {
            setStatusFilter('Out for Delivery');
            setPage(1);
          }}
        />
        <AdminStatCard
          label="Delivered"
          value={summary.deliveredOrdersCount || 0}
          icon={FiCheckCircle}
          accent="emerald"
          onClick={() => {
            setStatusFilter('Delivered');
            setPage(1);
          }}
        />
      </div>

      {/* 3. Search, Filters & Sort Controls */}
      <div className="bg-white p-4 sm:p-5 rounded-3xl border border-gray-200 shadow-2xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Search Box */}
          <div className="sm:col-span-2 relative">
            <input
              type="text"
              placeholder="Search Order ID, Customer Name, Phone, Email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-slate-900 focus:bg-white text-slate-900"
            />
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-slate-900 p-0.5"
              >
                <FiX className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Order Status Filter */}
          <div>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="w-full p-2 bg-slate-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-slate-900 text-slate-800"
            >
              <option value="all">All Order Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Processing">Processing</option>
              <option value="Packed">Packed</option>
              <option value="Out for Delivery">Out for Delivery</option>
              <option value="Delivered">Delivered</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>

          {/* Payment Status Filter */}
          <div>
            <select
              value={paymentStatusFilter}
              onChange={(e) => {
                setPaymentStatusFilter(e.target.value);
                setPage(1);
              }}
              className="w-full p-2 bg-slate-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-slate-900 text-slate-800"
            >
              <option value="all">All Payment Statuses</option>
              <option value="Paid">Paid Only</option>
              <option value="Pending">Pending Payment</option>
              <option value="Failed">Failed</option>
              <option value="Refunded">Refunded</option>
            </select>
          </div>

          {/* Sort By */}
          <div>
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              className="w-full p-2 bg-slate-50 border border-gray-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-slate-900"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="total_high">Highest Amount</option>
              <option value="total_low">Lowest Amount</option>
            </select>
          </div>
        </div>

        {/* Active Filters Reset Bar */}
        {isFilterActive && (
          <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs">
            <span className="text-slate-500 font-semibold">
              Showing filtered order results ({totalCount} orders)
            </span>
            <button
              onClick={handleResetFilters}
              className="text-emerald-700 hover:text-emerald-800 font-bold underline flex items-center gap-1"
            >
              <FiRefreshCw className="w-3 h-3" /> Reset Filters
            </button>
          </div>
        )}
      </div>

      {/* 4. Orders List Content Area */}
      {loading ? (
        <AdminLoadingState message="Loading customer orders..." />
      ) : error ? (
        <AdminErrorState title="Unable to load orders" message={error} onRetry={fetchOrders} />
      ) : orders.length === 0 ? (
        <AdminEmptyState
          title={isFilterActive ? 'No matching orders found' : 'No customer orders placed yet'}
          message={
            isFilterActive
              ? 'Try changing your search keywords or resetting status filters.'
              : 'Orders will appear here automatically when placed by customers.'
          }
          action={
            isFilterActive && (
              <button
                onClick={handleResetFilters}
                className="px-4 py-2 bg-slate-900 text-white font-bold text-xs rounded-xl"
              >
                Clear Search & Filters
              </button>
            )
          }
        />
      ) : (
        <>
          {/* Desktop Orders Table (≥ 768px) */}
          <div className="hidden md:block bg-white rounded-3xl border border-gray-200 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 text-slate-500 uppercase font-bold bg-slate-50/70">
                    <th className="p-3.5 pl-5">Order ID</th>
                    <th className="p-3.5">Date & Time</th>
                    <th className="p-3.5">Customer</th>
                    <th className="p-3.5">Items</th>
                    <th className="p-3.5">Total</th>
                    <th className="p-3.5">Payment</th>
                    <th className="p-3.5">Order Status</th>
                    <th className="p-3.5 pr-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {orders.map((ord) => {
                    const itemCount = ord.orderItems?.reduce((sum, i) => sum + i.quantity, 0) || ord.orderItems?.length || 0;

                    const statusStyle =
                      ord.orderStatus === 'Delivered'
                        ? 'bg-emerald-100 text-emerald-800'
                        : ord.orderStatus === 'Cancelled'
                        ? 'bg-rose-100 text-rose-800'
                        : ord.orderStatus === 'Out for Delivery'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-amber-100 text-amber-900';

                    const paymentStyle =
                      ord.paymentStatus === 'Paid'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : ord.paymentStatus === 'Failed'
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : 'bg-slate-100 text-slate-700 border-slate-200';

                    return (
                      <tr key={ord._id} className="hover:bg-slate-50/70 transition">
                        <td className="p-3.5 pl-5 font-mono font-bold text-slate-900">#{ord.orderId}</td>

                        <td className="p-3.5 text-slate-500">
                          {new Date(ord.createdAt).toLocaleDateString()}
                          <span className="text-[10px] text-slate-400 block font-normal">
                            {new Date(ord.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </td>

                        <td className="p-3.5">
                          <span className="font-bold text-slate-900 block truncate max-w-xs">
                            {ord.shippingAddress?.fullName || ord.user?.name || 'Customer'}
                          </span>
                          <span className="text-[10px] text-slate-500 font-mono block">
                            {ord.shippingAddress?.phone || ord.user?.mobile || ''}
                          </span>
                        </td>

                        <td className="p-3.5 font-semibold text-slate-700">{itemCount} items</td>

                        <td className="p-3.5 font-extrabold text-slate-900 text-sm">₹{ord.totalAmount}</td>

                        <td className="p-3.5">
                          <span className="font-semibold text-slate-800 block text-[11px]">{ord.paymentMethod}</span>
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold border inline-block mt-0.5 ${paymentStyle}`}>
                            {ord.paymentStatus}
                          </span>
                        </td>

                        <td className="p-3.5">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold inline-block ${statusStyle}`}>
                            {ord.orderStatus}
                          </span>
                        </td>

                        <td className="p-3.5 pr-5 text-right">
                          <button
                            onClick={() => navigate(`/admin/orders/${ord._id}`)}
                            className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-[11px] rounded-xl transition inline-flex items-center gap-1 shadow-2xs"
                          >
                            <FiEye className="w-3.5 h-3.5" />
                            <span>Details</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Orders List (< 768px) */}
          <div className="md:hidden space-y-3">
            {orders.map((ord) => {
              const itemCount = ord.orderItems?.reduce((sum, i) => sum + i.quantity, 0) || ord.orderItems?.length || 0;

              return (
                <div key={ord._id} className="bg-white rounded-2xl border border-gray-200 p-3.5 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                    <span className="font-mono font-extrabold text-xs text-slate-900">#{ord.orderId}</span>
                    <span
                      className={`text-[9px] font-extrabold px-2.5 py-0.5 rounded-full ${
                        ord.orderStatus === 'Delivered'
                          ? 'bg-emerald-100 text-emerald-800'
                          : ord.orderStatus === 'Cancelled'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {ord.orderStatus}
                    </span>
                  </div>

                  <div className="flex items-start justify-between text-xs">
                    <div>
                      <p className="font-bold text-slate-900">{ord.shippingAddress?.fullName || ord.user?.name || 'Customer'}</p>
                      <p className="text-[10px] text-slate-500">{new Date(ord.createdAt).toLocaleDateString()} • {itemCount} items</p>
                    </div>

                    <div className="text-right">
                      <p className="font-extrabold text-slate-900 text-sm">₹{ord.totalAmount}</p>
                      <span className="text-[10px] font-bold text-slate-500">{ord.paymentMethod} ({ord.paymentStatus})</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
                    <span className="text-[10px] text-slate-400">Gaya, Bihar</span>
                    <button
                      onClick={() => navigate(`/admin/orders/${ord._id}`)}
                      className="px-4 py-1.5 bg-slate-900 text-white text-[11px] font-bold rounded-xl flex items-center gap-1 shadow-xs"
                    >
                      <FiEye className="w-3.5 h-3.5" /> View Order Details
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 5. Pagination Bar */}
          {totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <span className="text-xs text-slate-500 font-semibold">
                Page {page} of {totalPages} ({totalCount} total orders)
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  disabled={page === 1}
                  onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                  className="px-3 py-1.5 bg-white border border-gray-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
                >
                  <FiChevronLeft className="w-4 h-4" /> Previous
                </button>

                <div className="flex items-center gap-1 px-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter((pNum) => pNum === 1 || pNum === totalPages || Math.abs(pNum - page) <= 1)
                    .map((pNum) => (
                      <button
                        key={pNum}
                        onClick={() => setPage(pNum)}
                        className={`w-8 h-8 rounded-xl text-xs font-bold transition ${
                          pNum === page
                            ? 'bg-slate-900 text-white shadow-xs'
                            : 'bg-white text-slate-700 border border-gray-200 hover:bg-slate-100'
                        }`}
                      >
                        {pNum}
                      </button>
                    ))}
                </div>

                <button
                  disabled={page === totalPages}
                  onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
                  className="px-3 py-1.5 bg-white border border-gray-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
                >
                  Next <FiChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
