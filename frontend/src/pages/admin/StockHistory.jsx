import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../../services/api';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import AdminLoadingState from '../../components/admin/AdminLoadingState';
import AdminErrorState from '../../components/admin/AdminErrorState';
import AdminEmptyState from '../../components/admin/AdminEmptyState';
import {
  FiArrowLeft,
  FiSearch,
  FiFilter,
  FiRefreshCw,
  FiChevronLeft,
  FiChevronRight,
  FiPlusCircle,
  FiMinusCircle,
  FiEdit3,
  FiUser,
  FiClock,
  FiX
} from 'react-icons/fi';

export default function StockHistory() {
  const [searchParams] = useSearchParams();
  const productIdParam = searchParams.get('product');

  // State
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Search & Filter State
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');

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

  // Fetch History
  useEffect(() => {
    fetchHistory();
  }, [productIdParam, debouncedSearch, typeFilter, page]);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams({
        page,
        limit: 15,
      });

      if (productIdParam) params.append('product', productIdParam);
      if (debouncedSearch.trim()) params.append('search', debouncedSearch.trim());
      if (typeFilter !== 'all') params.append('type', typeFilter);

      const res = await api.get(`/inventory/history?${params.toString()}`);

      if (res.data.success) {
        setMovements(res.data.movements || []);
        setTotalPages(res.data.pages || 1);
        setTotalCount(res.data.total || 0);
      } else {
        setError(res.data.message || 'Failed to load stock history');
      }
    } catch (err) {
      console.error('fetchHistory Error:', err);
      setError('Unable to load stock history. Please check connection.');
    } finally {
      setLoading(false);
    }
  };

  // Reset Filters
  const handleResetFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    setTypeFilter('all');
    setPage(1);
  };

  const isFilterActive = search !== '' || typeFilter !== 'all' || Boolean(productIdParam);

  return (
    <div className="space-y-6 pb-12">
      {/* 1. Header */}
      <AdminPageHeader
        title="Stock Movement History"
        description="Audit log of all stock additions, deductions, and manual inventory adjustments."
      >
        <Link
          to="/admin/inventory"
          className="px-4 py-2.5 bg-white border border-gray-200 text-slate-800 font-bold text-xs rounded-xl hover:bg-slate-100 transition flex items-center gap-1.5 shadow-2xs"
        >
          <FiArrowLeft className="w-4 h-4 text-slate-500" />
          <span>Back to Inventory</span>
        </Link>
      </AdminPageHeader>

      {/* 2. Filters & Search */}
      <div className="bg-white p-4 sm:p-5 rounded-3xl border border-gray-200 shadow-2xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {/* Search Input */}
          <div className="sm:col-span-2 relative">
            <input
              type="text"
              placeholder="Search product name, SKU, reason, admin..."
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

          {/* Movement Type Filter */}
          <div>
            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPage(1);
              }}
              className="w-full p-2 bg-slate-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-slate-900 text-slate-800"
            >
              <option value="all">All Movement Types</option>
              <option value="stock_in">Stock In (+)</option>
              <option value="stock_out">Stock Out (-)</option>
              <option value="adjustment">Manual Adjustment (=)</option>
            </select>
          </div>
        </div>

        {/* Active Filters Reset Bar */}
        {isFilterActive && (
          <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs">
            <span className="text-slate-500 font-semibold">
              Showing {totalCount} stock movement records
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

      {/* 3. History Content Area */}
      {loading ? (
        <AdminLoadingState message="Fetching stock history records..." />
      ) : error ? (
        <AdminErrorState title="Unable to load stock history" message={error} onRetry={fetchHistory} />
      ) : movements.length === 0 ? (
        <AdminEmptyState
          title={isFilterActive ? 'No matching stock movements found' : 'No stock history recorded yet'}
          message={
            isFilterActive
              ? 'Try changing your search terms or clearing movement filters.'
              : 'Stock adjustments and supplier deliveries will be logged here as they occur.'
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
          {/* Desktop History Table (≥ 768px) */}
          <div className="hidden md:block bg-white rounded-3xl border border-gray-200 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 text-slate-500 uppercase font-bold bg-slate-50/70">
                    <th className="p-3.5 pl-5">Date & Time</th>
                    <th className="p-3.5">Product</th>
                    <th className="p-3.5">SKU</th>
                    <th className="p-3.5">Type</th>
                    <th className="p-3.5">Stock Change</th>
                    <th className="p-3.5">Reason / Note</th>
                    <th className="p-3.5 pr-5 text-right">Performed By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {movements.map((m) => {
                    const isAdd = m.type === 'stock_in';
                    const isSub = m.type === 'stock_out';

                    return (
                      <tr key={m._id} className="hover:bg-slate-50/70 transition">
                        <td className="p-3.5 pl-5 text-slate-600 font-medium">
                          {new Date(m.createdAt).toLocaleDateString()}{' '}
                          <span className="text-[10px] text-slate-400 block font-normal">
                            {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </td>

                        <td className="p-3.5 font-bold text-slate-900 max-w-xs truncate">
                          {m.productNameSnapshot}
                        </td>

                        <td className="p-3.5 font-mono text-slate-600 font-bold">{m.skuSnapshot}</td>

                        <td className="p-3.5">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold inline-flex items-center gap-1 ${
                              isAdd
                                ? 'bg-emerald-100 text-emerald-800'
                                : isSub
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-blue-100 text-blue-800'
                            }`}
                          >
                            {isAdd ? <FiPlusCircle /> : isSub ? <FiMinusCircle /> : <FiEdit3 />}
                            <span>{isAdd ? 'Stock In' : isSub ? 'Stock Out' : 'Adjustment'}</span>
                          </span>
                        </td>

                        <td className="p-3.5">
                          <div className="font-extrabold text-slate-900 flex items-center gap-1.5">
                            <span className="text-slate-400 font-normal">{m.previousStock}</span>
                            <span>→</span>
                            <span className={isAdd ? 'text-emerald-700' : isSub ? 'text-rose-600' : 'text-slate-900'}>
                              {m.newStock}
                            </span>
                            <span className="text-[10px] font-bold text-slate-400">
                              ({isAdd ? `+${m.quantity}` : isSub ? `-${m.quantity}` : `${m.newStock - m.previousStock}`})
                            </span>
                          </div>
                        </td>

                        <td className="p-3.5 text-slate-600 max-w-xs truncate">{m.reason || 'N/A'}</td>

                        <td className="p-3.5 pr-5 text-right">
                          <span className="font-bold text-slate-800 block">{m.performedByName || 'Admin'}</span>
                          <span className="text-[10px] text-slate-400 block">{m.performedByEmail || ''}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile History Cards (< 768px) */}
          <div className="md:hidden space-y-3">
            {movements.map((m) => {
              const isAdd = m.type === 'stock_in';
              const isSub = m.type === 'stock_out';

              return (
                <div key={m._id} className="bg-white rounded-2xl border border-gray-200 p-3.5 shadow-2xs space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-extrabold text-slate-900 text-xs truncate leading-snug">{m.productNameSnapshot}</h4>
                      <p className="text-[10px] text-slate-500 font-mono">SKU: {m.skuSnapshot}</p>
                    </div>

                    <span
                      className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full shrink-0 flex items-center gap-1 ${
                        isAdd
                          ? 'bg-emerald-100 text-emerald-800'
                          : isSub
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}
                    >
                      {isAdd ? 'Stock In' : isSub ? 'Stock Out' : 'Adjustment'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1 border-t border-gray-100">
                    <span className="text-slate-500 font-medium">Stock Change:</span>
                    <span className="font-extrabold text-slate-900">
                      {m.previousStock} → <span className={isAdd ? 'text-emerald-700' : isSub ? 'text-rose-600' : ''}>{m.newStock}</span> ({isAdd ? `+${m.quantity}` : isSub ? `-${m.quantity}` : `${m.newStock - m.previousStock}`})
                    </span>
                  </div>

                  {m.reason && (
                    <p className="text-[11px] text-slate-600 font-medium">
                      Reason: <span className="text-slate-800 font-semibold">{m.reason}</span>
                    </p>
                  )}

                  <div className="flex items-center justify-between pt-1 text-[10px] text-slate-400">
                    <span>By: {m.performedByName || 'Admin'}</span>
                    <span>{new Date(m.createdAt).toLocaleDateString()} {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 4. Pagination */}
          {totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <span className="text-xs text-slate-500 font-semibold">
                Page {page} of {totalPages} ({totalCount} total movements)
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
