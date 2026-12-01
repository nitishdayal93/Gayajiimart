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
  FiAlertTriangle,
  FiCheckCircle,
  FiXCircle,
  FiSearch,
  FiRefreshCw,
  FiChevronLeft,
  FiChevronRight,
  FiPlus,
  FiMinus,
  FiEdit3,
  FiClock,
  FiX,
  FiArrowRight,
  FiArrowUpRight,
  FiArrowDownRight
} from 'react-icons/fi';

export default function AdminInventory() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // State
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [summary, setSummary] = useState({
    totalProducts: 0,
    inStockCount: 0,
    lowStockCount: 0,
    outOfStockCount: 0
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Search & Filter State
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [stockStatusFilter, setStockStatusFilter] = useState(searchParams.get('stockStatus') || 'all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sort, setSort] = useState('newest_updated');

  // Pagination State
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Update Stock Modal State
  const [stockModal, setStockModal] = useState({
    isOpen: false,
    product: null,
    type: 'stock_in', // 'stock_in', 'stock_out', 'adjustment'
    quantity: 5,
    customNewStock: 0,
    reason: '',
    isSubmitting: false,
    errorMessage: '',
    successMessage: ''
  });

  // Product Selection for Modal (when opened from top action)
  const [productSearchInput, setProductSearchInput] = useState('');
  const [searchedProductsList, setSearchedProductsList] = useState([]);

  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 400);
    return () => clearTimeout(handler);
  }, [search]);

  // Fetch Categories
  useEffect(() => {
    fetchCategories();
  }, []);

  // Fetch Inventory List
  useEffect(() => {
    fetchInventory();
  }, [debouncedSearch, stockStatusFilter, categoryFilter, statusFilter, sort, page]);

  const fetchCategories = async () => {
    try {
      const res = await api.get('/admin/categories');
      if (res.data.success) {
        setCategories(res.data.data || res.data.categories || []);
      }
    } catch (err) {
      console.error('Error fetching categories:', err);
    }
  };

  const fetchInventory = async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams({
        page,
        limit: 12,
        sort,
      });

      if (debouncedSearch.trim()) params.append('search', debouncedSearch.trim());
      if (stockStatusFilter !== 'all') params.append('stockStatus', stockStatusFilter);
      if (categoryFilter !== 'all') params.append('category', categoryFilter);
      if (statusFilter !== 'all') params.append('status', statusFilter);

      const res = await api.get(`/inventory?${params.toString()}`);

      if (res.data.success) {
        setProducts(res.data.products || []);
        setTotalPages(res.data.pages || 1);
        setTotalCount(res.data.total || 0);
        if (res.data.summary) setSummary(res.data.summary);
      } else {
        setError(res.data.message || 'Failed to load inventory data');
      }
    } catch (err) {
      console.error('fetchInventory Error:', err);
      setError('Unable to load inventory data. Please check backend connection.');
    } finally {
      setLoading(false);
    }
  };

  // Open Update Modal for Specific Product
  const handleOpenStockModal = (product) => {
    setStockModal({
      isOpen: true,
      product,
      type: 'stock_in',
      quantity: 5,
      customNewStock: product ? product.stockQuantity : 0,
      reason: '',
      isSubmitting: false,
      errorMessage: '',
      successMessage: ''
    });
  };

  // Calculate live preview new stock
  const calculateNewStockPreview = () => {
    if (!stockModal.product) return 0;
    const current = stockModal.product.stockQuantity || 0;
    const qty = Math.abs(Number(stockModal.quantity) || 0);

    if (stockModal.type === 'stock_in') return current + qty;
    if (stockModal.type === 'stock_out') return current - qty;
    if (stockModal.type === 'adjustment') return Number(stockModal.customNewStock) || 0;
    return current;
  };

  const newStockPreview = calculateNewStockPreview();
  const isNegativeStock = newStockPreview < 0;

  // Submit Stock Update
  const handleStockSubmit = async (e) => {
    e.preventDefault();
    if (!stockModal.product) return;

    if (isNegativeStock) {
      setStockModal((prev) => ({
        ...prev,
        errorMessage: 'Resulting stock cannot be negative. Please adjust quantity.'
      }));
      return;
    }

    try {
      setStockModal((prev) => ({ ...prev, isSubmitting: true, errorMessage: '', successMessage: '' }));

      const payload = {
        type: stockModal.type,
        quantity: Math.abs(Number(stockModal.quantity) || 0),
        newStock: Number(stockModal.customNewStock) || 0,
        reason: stockModal.reason.trim()
      };

      const res = await api.patch(`/inventory/${stockModal.product._id}/stock`, payload);

      if (res.data.success) {
        setStockModal((prev) => ({
          ...prev,
          isSubmitting: false,
          successMessage: `Stock updated: ${res.data.stockMovement?.previousStock} → ${res.data.stockMovement?.newStock}`
        }));

        fetchInventory();

        setTimeout(() => {
          setStockModal((prev) => ({ ...prev, isOpen: false }));
        }, 1200);
      }
    } catch (err) {
      console.error('handleStockSubmit Error:', err);
      const msg = err.response?.data?.message || 'Failed to update stock. Please try again.';
      setStockModal((prev) => ({ ...prev, isSubmitting: false, errorMessage: msg }));
    }
  };

  // Reset Filters
  const handleResetFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    setStockStatusFilter('all');
    setCategoryFilter('all');
    setStatusFilter('all');
    setSort('newest_updated');
    setPage(1);
  };

  const isFilterActive =
    search !== '' ||
    stockStatusFilter !== 'all' ||
    categoryFilter !== 'all' ||
    statusFilter !== 'all' ||
    sort !== 'newest_updated';

  return (
    <div className="space-y-6 pb-12">
      {/* 1. Header */}
      <AdminPageHeader
        title="Inventory Management"
        description="Monitor live stock levels, perform stock movements, and track inventory history."
      >
        <div className="flex items-center gap-2">
          <Link
            to="/admin/inventory/history"
            className="px-4 py-2.5 bg-white border border-gray-200 text-slate-800 font-bold text-xs rounded-xl hover:bg-slate-100 transition flex items-center gap-1.5 shadow-2xs"
          >
            <FiClock className="w-4 h-4 text-slate-500" />
            <span>View Stock History</span>
          </Link>

          <button
            onClick={() => handleOpenStockModal(products[0] || null)}
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-1.5 transition-all"
          >
            <FiPlus className="w-4 h-4" />
            <span>Update Stock</span>
          </button>
        </div>
      </AdminPageHeader>

      {/* 2. Top Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <AdminStatCard
          label="Total Products"
          value={summary.totalProducts || 0}
          icon={FiBox}
          accent="slate"
        />
        <AdminStatCard
          label="In Stock"
          value={summary.inStockCount || 0}
          icon={FiCheckCircle}
          accent="emerald"
          note="Sufficient stock (>5)"
        />
        <AdminStatCard
          label="Low Stock"
          value={summary.lowStockCount || 0}
          icon={FiAlertTriangle}
          accent={summary.lowStockCount > 0 ? 'amber' : 'slate'}
          note="Stock 1–5 units"
          onClick={() => {
            setStockStatusFilter('lowStock');
            setPage(1);
          }}
        />
        <AdminStatCard
          label="Out of Stock"
          value={summary.outOfStockCount || 0}
          icon={FiXCircle}
          accent={summary.outOfStockCount > 0 ? 'rose' : 'slate'}
          note="Stock 0 units"
          onClick={() => {
            setStockStatusFilter('outOfStock');
            setPage(1);
          }}
        />
      </div>

      {/* 3. Search, Filters & Sort Controls */}
      <div className="bg-white p-4 sm:p-5 rounded-3xl border border-gray-200 shadow-2xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Search Input */}
          <div className="sm:col-span-2 relative">
            <input
              type="text"
              placeholder="Search product name, SKU, brand..."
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

          {/* Stock Status Filter */}
          <div>
            <select
              value={stockStatusFilter}
              onChange={(e) => {
                setStockStatusFilter(e.target.value);
                setPage(1);
              }}
              className="w-full p-2 bg-slate-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-slate-900 text-slate-800"
            >
              <option value="all">All Stock Statuses</option>
              <option value="inStock">In Stock (&gt;5)</option>
              <option value="lowStock">Low Stock (1–5)</option>
              <option value="outOfStock">Out of Stock (0)</option>
            </select>
          </div>

          {/* Category Filter */}
          <div>
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="w-full p-2 bg-slate-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-slate-900 text-slate-800"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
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
              <option value="newest_updated">Recently Updated</option>
              <option value="oldest_updated">Oldest Updated</option>
              <option value="stock_low">Stock: Low to High</option>
              <option value="stock_high">Stock: High to Low</option>
              <option value="name_asc">Product Name: A–Z</option>
            </select>
          </div>
        </div>

        {/* Active Filters Reset Bar */}
        {isFilterActive && (
          <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs">
            <span className="text-slate-500 font-semibold">
              Showing filtered inventory results ({totalCount} items)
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

      {/* 4. Inventory List Content Area */}
      {loading ? (
        <AdminLoadingState message="Loading inventory stock levels..." />
      ) : error ? (
        <AdminErrorState title="Unable to load inventory" message={error} onRetry={fetchInventory} />
      ) : products.length === 0 ? (
        <AdminEmptyState
          title={isFilterActive ? 'No matching inventory items found' : 'No items in inventory'}
          message={
            isFilterActive
              ? 'Try adjusting your stock level filters or search terms.'
              : 'Add products to Gaya Jii Mart catalog to manage inventory stock.'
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
          {/* Desktop Inventory Table (≥ 768px) */}
          <div className="hidden md:block bg-white rounded-3xl border border-gray-200 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 text-slate-500 uppercase font-bold bg-slate-50/70">
                    <th className="p-3.5 pl-5">Product</th>
                    <th className="p-3.5">SKU</th>
                    <th className="p-3.5">Category</th>
                    <th className="p-3.5">Current Stock</th>
                    <th className="p-3.5">Low Limit</th>
                    <th className="p-3.5">Stock Status</th>
                    <th className="p-3.5">Last Updated</th>
                    <th className="p-3.5 pr-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {products.map((p) => {
                    const isOut = p.stockQuantity === 0;
                    const isLow = p.stockQuantity > 0 && p.stockQuantity <= (p.lowStockThreshold || 5);

                    return (
                      <tr key={p._id} className="hover:bg-slate-50/70 transition">
                        <td className="p-3.5 pl-5">
                          <div className="flex items-center gap-3">
                            <img
                              src={p.images?.[0] || 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=300&q=80'}
                              alt={p.name}
                              onError={(e) => {
                                e.target.onerror = null;
                                e.target.src = 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=300&q=80';
                              }}
                              className="w-10 h-10 object-cover rounded-xl border border-gray-200 shrink-0 bg-slate-100"
                            />
                            <div className="min-w-0 max-w-xs">
                              <span className="font-bold text-slate-900 block truncate text-xs">
                                {p.name}
                              </span>
                              <span className="text-[10px] text-slate-400 font-medium block">
                                {p.brand || 'Gaya Jii Mart'} {p.unit ? `• ${p.weight || '1'} ${p.unit}` : ''}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="p-3.5 font-mono text-slate-700 font-bold">{p.sku}</td>

                        <td className="p-3.5 text-slate-700 font-semibold">{p.category?.name || 'Uncategorized'}</td>

                        <td className="p-3.5 font-extrabold text-slate-900 text-sm">
                          {p.stockQuantity} <span className="text-xs font-normal text-slate-500">{p.unit || 'units'}</span>
                        </td>

                        <td className="p-3.5 text-slate-500 font-semibold">{p.lowStockThreshold || 5} units</td>

                        <td className="p-3.5">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold inline-block ${
                              isOut
                                ? 'bg-rose-100 text-rose-800 border border-rose-200'
                                : isLow
                                ? 'bg-amber-100 text-amber-900 border border-amber-200'
                                : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            }`}
                          >
                            {isOut ? 'Out of Stock' : isLow ? 'Low Stock' : 'In Stock'}
                          </span>
                        </td>

                        <td className="p-3.5 text-slate-500 text-[11px]">
                          {new Date(p.updatedAt).toLocaleDateString()}{' '}
                          <span className="text-[10px] text-slate-400 block">
                            {new Date(p.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </td>

                        <td className="p-3.5 pr-5 text-right space-x-2">
                          <button
                            onClick={() => handleOpenStockModal(p)}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] rounded-xl transition shadow-xs inline-flex items-center gap-1"
                          >
                            <FiEdit3 className="w-3.5 h-3.5" />
                            <span>Update</span>
                          </button>

                          <Link
                            to={`/admin/inventory/history?product=${p._id}`}
                            className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] rounded-xl transition inline-flex items-center gap-1"
                            title="View product stock history"
                          >
                            <FiClock className="w-3.5 h-3.5" />
                            <span>History</span>
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Inventory Cards (< 768px) */}
          <div className="md:hidden space-y-3">
            {products.map((p) => {
              const isOut = p.stockQuantity === 0;
              const isLow = p.stockQuantity > 0 && p.stockQuantity <= (p.lowStockThreshold || 5);

              return (
                <div key={p._id} className="bg-white rounded-2xl border border-gray-200 p-3.5 shadow-2xs space-y-3">
                  <div className="flex gap-3">
                    <img
                      src={p.images?.[0] || 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=300&q=80'}
                      alt={p.name}
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=300&q=80';
                      }}
                      className="w-14 h-14 object-cover rounded-xl border border-gray-200 shrink-0 bg-slate-100"
                    />

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-start justify-between gap-1">
                        <h3 className="font-extrabold text-slate-900 text-xs truncate leading-snug">{p.name}</h3>
                        <span
                          className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full shrink-0 ${
                            isOut
                              ? 'bg-rose-100 text-rose-800'
                              : isLow
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {isOut ? 'Out of Stock' : isLow ? 'Low Stock' : 'In Stock'}
                        </span>
                      </div>

                      <p className="text-[10px] text-slate-500 font-mono">SKU: {p.sku}</p>

                      <div className="flex items-center justify-between pt-0.5 text-xs">
                        <span className="font-extrabold text-slate-900 text-sm">
                          {p.stockQuantity} <span className="text-[10px] text-slate-500 font-normal">{p.unit || 'units'}</span>
                        </span>
                        <span className="text-[10px] text-slate-400">Limit: {p.lowStockThreshold || 5} units</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions Footer */}
                  <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs">
                    <span className="text-[10px] text-slate-400">
                      Updated: {new Date(p.updatedAt).toLocaleDateString()}
                    </span>

                    <div className="flex items-center gap-2">
                      <Link
                        to={`/admin/inventory/history?product=${p._id}`}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg text-[11px]"
                      >
                        History
                      </Link>

                      <button
                        onClick={() => handleOpenStockModal(p)}
                        className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-[11px] flex items-center gap-1 shadow-xs"
                      >
                        <FiEdit3 className="w-3 h-3" /> Update Stock
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 5. Pagination */}
          {totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <span className="text-xs text-slate-500 font-semibold">
                Page {page} of {totalPages} ({totalCount} total items)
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

      {/* 6. Stock Update Modal */}
      {stockModal.isOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-5 shadow-2xl relative my-8">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900">Update Product Stock</h3>
              <button
                onClick={() => setStockModal((prev) => ({ ...prev, isOpen: false }))}
                className="p-1 rounded-lg text-gray-400 hover:text-slate-900"
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>

            {/* Product Selector Dropdown if no product pre-selected */}
            {!stockModal.product ? (
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 block">Select Product to Update</label>
                <select
                  onChange={(e) => {
                    const sel = products.find((p) => p._id === e.target.value);
                    if (sel) handleOpenStockModal(sel);
                  }}
                  className="w-full p-2.5 bg-slate-50 border border-gray-200 rounded-xl text-xs font-bold text-slate-900"
                >
                  <option value="">Select a product...</option>
                  {products.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} (SKU: {p.sku}) — Stock: {p.stockQuantity}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              /* Selected Product Summary Header */
              <div className="p-3 bg-slate-50 border border-gray-200 rounded-2xl flex items-center gap-3">
                <img
                  src={stockModal.product.images?.[0] || 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=300&q=80'}
                  alt={stockModal.product.name}
                  className="w-12 h-12 object-cover rounded-xl border border-gray-200 shrink-0 bg-white"
                />
                <div className="min-w-0 flex-1">
                  <h4 className="font-extrabold text-slate-900 text-xs truncate">{stockModal.product.name}</h4>
                  <p className="text-[10px] text-slate-500 font-mono">SKU: {stockModal.product.sku}</p>
                  <p className="text-[11px] font-bold text-slate-700 mt-0.5">
                    Current Stock: <span className="text-emerald-700 font-extrabold">{stockModal.product.stockQuantity} {stockModal.product.unit || 'units'}</span>
                  </p>
                </div>
              </div>
            )}

            {stockModal.product && (
              <form onSubmit={handleStockSubmit} className="space-y-4 text-xs">
                {/* Error / Success Messages */}
                {stockModal.errorMessage && (
                  <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl flex items-start gap-2 text-xs">
                    <FiAlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                    <span>{stockModal.errorMessage}</span>
                  </div>
                )}
                {stockModal.successMessage && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold rounded-xl flex items-center gap-2 text-xs">
                    <FiCheckCircle className="w-4 h-4 text-emerald-600" />
                    <span>{stockModal.successMessage}</span>
                  </div>
                )}

                {/* Adjustment Type Tabs */}
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700 block">Adjustment Action</label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setStockModal((prev) => ({ ...prev, type: 'stock_in' }))}
                      className={`py-2 px-3 rounded-xl font-bold text-xs border flex items-center justify-center gap-1 transition ${
                        stockModal.type === 'stock_in'
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                          : 'bg-slate-50 text-slate-700 border-gray-200 hover:bg-slate-100'
                      }`}
                    >
                      <FiPlus className="w-3.5 h-3.5" /> Stock In (+)
                    </button>

                    <button
                      type="button"
                      onClick={() => setStockModal((prev) => ({ ...prev, type: 'stock_out' }))}
                      className={`py-2 px-3 rounded-xl font-bold text-xs border flex items-center justify-center gap-1 transition ${
                        stockModal.type === 'stock_out'
                          ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                          : 'bg-slate-50 text-slate-700 border-gray-200 hover:bg-slate-100'
                      }`}
                    >
                      <FiMinus className="w-3.5 h-3.5" /> Stock Out (-)
                    </button>

                    <button
                      type="button"
                      onClick={() => setStockModal((prev) => ({ ...prev, type: 'adjustment' }))}
                      className={`py-2 px-3 rounded-xl font-bold text-xs border flex items-center justify-center gap-1 transition ${
                        stockModal.type === 'adjustment'
                          ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                          : 'bg-slate-50 text-slate-700 border-gray-200 hover:bg-slate-100'
                      }`}
                    >
                      <FiEdit3 className="w-3.5 h-3.5" /> Manual (=)
                    </button>
                  </div>
                </div>

                {/* Quantity Input */}
                {stockModal.type !== 'adjustment' ? (
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700 block">
                      {stockModal.type === 'stock_in' ? 'Quantity to Add (+)' : 'Quantity to Remove (-)'}
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={stockModal.quantity}
                      onChange={(e) => setStockModal({ ...stockModal, quantity: e.target.value })}
                      placeholder="e.g. 10"
                      className="w-full p-2.5 bg-slate-50 border border-gray-200 rounded-xl text-xs font-extrabold focus:outline-none focus:border-slate-900 text-slate-900"
                    />
                  </div>
                ) : (
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700 block">Exact New Target Stock (=)</label>
                    <input
                      type="number"
                      required
                      min="0"
                      value={stockModal.customNewStock}
                      onChange={(e) => setStockModal({ ...stockModal, customNewStock: e.target.value })}
                      placeholder="e.g. 25"
                      className="w-full p-2.5 bg-slate-50 border border-gray-200 rounded-xl text-xs font-extrabold focus:outline-none focus:border-slate-900 text-slate-900"
                    />
                  </div>
                )}

                {/* Reason Note Input */}
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">Reason / Note (Optional)</label>
                  <input
                    type="text"
                    value={stockModal.reason}
                    onChange={(e) => setStockModal({ ...stockModal, reason: e.target.value })}
                    placeholder={
                      stockModal.type === 'stock_in'
                        ? 'e.g. New supplier delivery'
                        : stockModal.type === 'stock_out'
                        ? 'e.g. Damaged / expired items'
                        : 'e.g. Physical audit recount'
                    }
                    className="w-full p-2.5 bg-slate-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-slate-900 text-slate-900"
                  />
                </div>

                {/* Live Preview Box */}
                <div
                  className={`p-3 rounded-2xl border flex items-center justify-between text-xs font-bold ${
                    isNegativeStock
                      ? 'bg-rose-50 border-rose-200 text-rose-900'
                      : 'bg-slate-50 border-gray-200 text-slate-900'
                  }`}
                >
                  <span>Resulting Stock:</span>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500 font-semibold">{stockModal.product.stockQuantity}</span>
                    <span>→</span>
                    <span className={`text-base font-extrabold ${isNegativeStock ? 'text-rose-600' : 'text-emerald-700'}`}>
                      {newStockPreview} {stockModal.product.unit || 'units'}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setStockModal((prev) => ({ ...prev, isOpen: false }))}
                    className="w-1/2 py-2.5 border border-gray-300 text-slate-700 rounded-xl font-bold text-xs hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={stockModal.isSubmitting || isNegativeStock}
                    className="w-1/2 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-sm"
                  >
                    {stockModal.isSubmitting ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <span>Save Stock Update</span>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
