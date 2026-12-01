import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import AdminStatCard from '../../components/admin/AdminStatCard';
import AdminLoadingState from '../../components/admin/AdminLoadingState';
import AdminErrorState from '../../components/admin/AdminErrorState';
import AdminEmptyState from '../../components/admin/AdminEmptyState';
import {
  FiUsers,
  FiCheckCircle,
  FiLock,
  FiUserPlus,
  FiSearch,
  FiEye,
  FiChevronLeft,
  FiChevronRight,
  FiAlertTriangle,
  FiX,
  FiRefreshCw
} from 'react-icons/fi';

export default function AdminCustomers() {
  const navigate = useNavigate();

  const [customers, setCustomers] = useState([]);
  const [summary, setSummary] = useState({
    totalCustomers: 0,
    activeCustomers: 0,
    blockedCustomers: 0,
    newCustomers30Days: 0
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters & Sorting state
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  // Block Modal state
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [blockReason, setBlockReason] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 400);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  const fetchCustomers = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        search: debouncedSearch,
        status: statusFilter,
        dateRange: dateFilter,
        sort: sortBy
      };

      const res = await api.get('/admin/customers', { params });
      if (res.data.success) {
        setCustomers(res.data.customers || []);
        if (res.data.summary) setSummary(res.data.summary);
        if (res.data.pagination) setPagination(res.data.pagination);
      }
    } catch (err) {
      console.error('Error fetching customers:', err);
      setError(err.response?.data?.message || 'Failed to load customers');
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, debouncedSearch, statusFilter, dateFilter, sortBy]);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= pagination.totalPages) {
      setPagination((prev) => ({ ...prev, page: newPage }));
    }
  };

  const handleToggleStatus = async () => {
    if (!selectedCustomer) return;
    try {
      setUpdatingStatus(true);
      const newStatus = selectedCustomer.status === 'blocked' ? 'active' : 'blocked';
      const res = await api.put(`/admin/customers/${selectedCustomer._id}/status`, {
        status: newStatus,
        reason: blockReason
      });

      if (res.data.success) {
        setSelectedCustomer(null);
        setBlockReason('');
        fetchCustomers();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error updating customer status');
    } finally {
      setUpdatingStatus(false);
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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <AdminPageHeader
        title="Customers"
        description="View and manage registered customers."
      >
        <button
          onClick={fetchCustomers}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-300 text-slate-700 text-xs font-bold rounded-xl hover:bg-gray-50 transition-colors shadow-2xs"
        >
          <FiRefreshCw className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </AdminPageHeader>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <AdminStatCard
          label="Total Customers"
          value={summary.totalCustomers}
          icon={FiUsers}
          accent="blue"
        />
        <AdminStatCard
          label="Active Customers"
          value={summary.activeCustomers}
          icon={FiCheckCircle}
          accent="emerald"
        />
        <AdminStatCard
          label="Blocked Customers"
          value={summary.blockedCustomers}
          icon={FiLock}
          accent="rose"
        />
        <AdminStatCard
          label="New Customers"
          value={summary.newCustomers30Days}
          icon={FiUserPlus}
          note="Last 30 Days"
          accent="amber"
        />
      </div>

      {/* Search, Filter & Sort Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-2xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search Box */}
          <div className="relative">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
            <input
              type="text"
              placeholder="Search name, email, phone..."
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

          {/* Account Status Filter */}
          <div>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              className="w-full py-2 px-3 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all bg-white text-slate-700 font-medium"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="blocked">Blocked / Inactive</option>
            </select>
          </div>

          {/* Registration Date Filter */}
          <div>
            <select
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              className="w-full py-2 px-3 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all bg-white text-slate-700 font-medium"
            >
              <option value="all">All Time Joined</option>
              <option value="today">Joined Today</option>
              <option value="7days">Joined Last 7 Days</option>
              <option value="30days">Joined Last 30 Days</option>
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
              className="w-full py-2 px-3 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all bg-white text-slate-700 font-medium"
            >
              <option value="newest">Sort: Newest Customers</option>
              <option value="oldest">Sort: Oldest Customers</option>
              <option value="name_asc">Sort: Name A-Z</option>
              <option value="name_desc">Sort: Name Z-A</option>
              <option value="highest_spent">Sort: Highest Spending</option>
              <option value="lowest_spent">Sort: Lowest Spending</option>
              <option value="most_orders">Sort: Most Orders</option>
              <option value="least_orders">Sort: Least Orders</option>
            </select>
          </div>
        </div>

        {/* Clear Filters indicator */}
        {(debouncedSearch || statusFilter !== 'all' || dateFilter !== 'all' || sortBy !== 'newest') && (
          <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs">
            <span className="text-gray-500 font-medium">
              Filtered results ({pagination.total} matches)
            </span>
            <button
              onClick={() => {
                setSearchTerm('');
                setDebouncedSearch('');
                setStatusFilter('all');
                setDateFilter('all');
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

      {/* Main Content Area */}
      {loading ? (
        <AdminLoadingState message="Loading customers directory..." />
      ) : error ? (
        <AdminErrorState message={error} onRetry={fetchCustomers} />
      ) : customers.length === 0 ? (
        <AdminEmptyState
          title="No customers found"
          message={debouncedSearch || statusFilter !== 'all' ? "No customers match your search criteria." : "No registered customers yet."}
          actionText={debouncedSearch || statusFilter !== 'all' ? "Clear Search" : null}
          onAction={() => {
            setSearchTerm('');
            setStatusFilter('all');
            setDateFilter('all');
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
                    <th className="p-3.5">Customer</th>
                    <th className="p-3.5">Email</th>
                    <th className="p-3.5">Phone</th>
                    <th className="p-3.5 text-center">Orders</th>
                    <th className="p-3.5 text-right">Total Spent</th>
                    <th className="p-3.5 text-center">Status</th>
                    <th className="p-3.5">Joined</th>
                    <th className="p-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-xs">
                  {customers.map((c) => (
                    <tr key={c._id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="p-3.5 font-bold text-slate-900">{c.name}</td>
                      <td className="p-3.5 text-gray-600 font-medium">{c.email}</td>
                      <td className="p-3.5 text-gray-600 font-mono">{c.mobile || 'N/A'}</td>
                      <td className="p-3.5 text-center font-bold text-slate-900">{c.orderCount || 0}</td>
                      <td className="p-3.5 text-right font-extrabold text-emerald-700">₹{(c.totalSpent || 0).toLocaleString('en-IN')}</td>
                      <td className="p-3.5 text-center">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-bold text-[10px] uppercase tracking-wide ${
                          c.status === 'blocked' ? 'bg-rose-100 text-rose-800 border border-rose-200' : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        }`}>
                          {c.status || 'active'}
                        </span>
                      </td>
                      <td className="p-3.5 text-gray-500 font-medium whitespace-nowrap">{formatDate(c.createdAt)}</td>
                      <td className="p-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => navigate(`/admin/customers/${c._id}`)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 text-slate-700 font-bold rounded-lg hover:bg-slate-200 transition-colors"
                          >
                            <FiEye /> View
                          </button>
                          <button
                            onClick={() => setSelectedCustomer(c)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                              c.status === 'blocked'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                : 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                            }`}
                          >
                            {c.status === 'blocked' ? 'Unblock' : 'Block'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Customers List View (Compact Cards) */}
          <div className="block md:hidden space-y-3">
            {customers.map((c) => (
              <div
                key={c._id}
                className="bg-white p-4 rounded-2xl border border-gray-200 shadow-2xs space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">{c.name}</h3>
                    <p className="text-xs text-gray-600 font-medium break-all">{c.email}</p>
                    <p className="text-xs text-gray-500 font-mono mt-0.5">{c.mobile || 'N/A'}</p>
                  </div>
                  <span className={`shrink-0 px-2.5 py-0.5 rounded-full font-bold text-[10px] uppercase ${
                    c.status === 'blocked' ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                  }`}>
                    {c.status || 'active'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-xs">
                  <div>
                    <span className="text-gray-400 font-medium text-[10px] block uppercase">Orders</span>
                    <span className="font-extrabold text-slate-800">{c.orderCount || 0}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 font-medium text-[10px] block uppercase">Total Spent</span>
                    <span className="font-extrabold text-emerald-700">₹{(c.totalSpent || 0).toLocaleString('en-IN')}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-gray-100 text-xs">
                  <span className="text-gray-400 text-[11px]">Joined: {formatDate(c.createdAt)}</span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => navigate(`/admin/customers/${c._id}`)}
                      className="px-3 py-1.5 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-colors"
                    >
                      View Customer
                    </button>
                    <button
                      onClick={() => setSelectedCustomer(c)}
                      className={`px-3 py-1.5 rounded-xl font-bold transition-colors ${
                        c.status === 'blocked'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {c.status === 'blocked' ? 'Unblock' : 'Block'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Server-Side Pagination Bar */}
          <div className="bg-white px-4 py-3 rounded-2xl border border-gray-200 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="text-gray-500 font-medium">
              Showing page <span className="font-bold text-slate-900">{pagination.page}</span> of{' '}
              <span className="font-bold text-slate-900">{pagination.totalPages}</span> ({pagination.total} total customers)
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

      {/* Confirmation Modal for Block / Unblock */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-gray-200 shadow-xl max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in duration-150">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-2xl flex items-center justify-center text-lg ${
                  selectedCustomer.status === 'blocked' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                }`}>
                  <FiAlertTriangle />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    {selectedCustomer.status === 'blocked' ? `Unblock ${selectedCustomer.name}?` : `Block ${selectedCustomer.name}?`}
                  </h3>
                  <p className="text-xs text-gray-500 font-mono">{selectedCustomer.email}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedCustomer(null)}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <FiX className="text-lg" />
              </button>
            </div>

            <div className="text-xs text-slate-600 space-y-2 bg-slate-50 p-3 rounded-2xl border border-slate-100">
              {selectedCustomer.status === 'blocked' ? (
                <p>Unblocking will restore customer account access. Orders and saved addresses remain preserved.</p>
              ) : (
                <p>Blocked customers will not be able to log in or place new orders. All existing orders, order history, and address records remain preserved.</p>
              )}
            </div>

            {selectedCustomer.status !== 'blocked' && (
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Reason for blocking (Optional)</label>
                <textarea
                  rows={2}
                  value={blockReason}
                  onChange={(e) => setBlockReason(e.target.value)}
                  placeholder="e.g. Repeated fraudulent order attempts"
                  className="w-full p-2.5 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-rose-500 focus:border-rose-500 outline-none"
                />
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                onClick={() => setSelectedCustomer(null)}
                disabled={updatingStatus}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-gray-100 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleToggleStatus}
                disabled={updatingStatus}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold text-white transition-colors ${
                  selectedCustomer.status === 'blocked'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {updatingStatus
                  ? 'Updating customer...'
                  : selectedCustomer.status === 'blocked'
                  ? 'Confirm Unblock'
                  : 'Confirm Block Customer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
