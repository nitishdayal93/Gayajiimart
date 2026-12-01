import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import AdminStatCard from '../../components/admin/AdminStatCard';
import AdminLoadingState from '../../components/admin/AdminLoadingState';
import AdminErrorState from '../../components/admin/AdminErrorState';
import AdminEmptyState from '../../components/admin/AdminEmptyState';
import {
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiSearch,
  FiFilter,
  FiShoppingBag,
  FiCheckCircle,
  FiXCircle,
  FiAlertTriangle,
  FiEye,
  FiRefreshCw,
  FiChevronLeft,
  FiChevronRight,
  FiStar,
  FiTag,
  FiX
} from 'react-icons/fi';

export default function AdminProducts() {
  const navigate = useNavigate();

  // State
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [summary, setSummary] = useState({
    totalProducts: 0,
    activeProducts: 0,
    inactiveProducts: 0,
    outOfStockProducts: 0,
    lowStockProductsCount: 0
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Search & Filter State
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [stockStatusFilter, setStockStatusFilter] = useState('all');
  const [flagFilter, setFlagFilter] = useState('all');
  const [sort, setSort] = useState('newest');

  // Pagination State
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Action Confirmation Modal State
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    actionType: null, // 'delete' or 'toggleStatus'
    productId: null,
    isSubmitting: false
  });

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1); // Reset to page 1 on new search
    }, 400);

    return () => clearTimeout(handler);
  }, [search]);

  // Fetch Categories for dropdown
  useEffect(() => {
    fetchCategories();
  }, []);

  // Fetch Products whenever filters/page change
  useEffect(() => {
    fetchProducts();
  }, [debouncedSearch, categoryFilter, statusFilter, stockStatusFilter, flagFilter, sort, page]);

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

  const fetchProducts = async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams({
        page,
        limit: 12,
        sort,
      });

      if (debouncedSearch.trim()) params.append('search', debouncedSearch.trim());
      if (categoryFilter !== 'all') params.append('category', categoryFilter);
      if (statusFilter !== 'all') params.append('status', statusFilter);
      if (stockStatusFilter !== 'all') params.append('stockStatus', stockStatusFilter);
      if (flagFilter !== 'all') params.append('flag', flagFilter);

      const res = await api.get(`/products/admin/all?${params.toString()}`);

      if (res.data.success) {
        setProducts(res.data.products || []);
        setTotalPages(res.data.pages || 1);
        setTotalCount(res.data.total || 0);
        if (res.data.summary) setSummary(res.data.summary);
      } else {
        setError(res.data.message || 'Failed to fetch product catalog');
      }
    } catch (err) {
      console.error('fetchProducts Error:', err);
      setError('Unable to load product list. Please check server connection.');
    } finally {
      setLoading(false);
    }
  };

  // Status Quick Toggle Handler
  const handleToggleStatusClick = (p) => {
    const nextStatus = p.status === 'active' ? 'Inactive' : 'Active';
    setConfirmModal({
      isOpen: true,
      title: `${nextStatus} Product?`,
      message: `Are you sure you want to change "${p.name}" status to ${nextStatus}? ${
        nextStatus === 'Inactive' ? 'Inactive products will not appear in customer search results.' : 'Active products will be visible for customer purchase.'
      }`,
      actionType: 'toggleStatus',
      productId: p._id,
      isSubmitting: false
    });
  };

  // Delete Click Handler
  const handleDeleteClick = (p) => {
    setConfirmModal({
      isOpen: true,
      title: 'Delete Product?',
      message: `Are you sure you want to delete "${p.name}" (SKU: ${p.sku})? If this product has existing customer orders, it will be safely deactivated instead of deleted to preserve order history.`,
      actionType: 'delete',
      productId: p._id,
      isSubmitting: false
    });
  };

  // Execute Confirmation Action
  const executeConfirmAction = async () => {
    const { actionType, productId } = confirmModal;
    if (!productId) return;

    try {
      setConfirmModal((prev) => ({ ...prev, isSubmitting: true }));

      if (actionType === 'toggleStatus') {
        const res = await api.patch(`/products/admin/${productId}/status`);
        if (res.data.success) {
          fetchProducts();
        }
      } else if (actionType === 'delete') {
        const res = await api.delete(`/products/admin/${productId}`);
        if (res.data.success) {
          fetchProducts();
        }
      }

      setConfirmModal({
        isOpen: false,
        title: '',
        message: '',
        actionType: null,
        productId: null,
        isSubmitting: false
      });
    } catch (err) {
      alert(err.response?.data?.message || 'Action failed. Please try again.');
      setConfirmModal((prev) => ({ ...prev, isSubmitting: false }));
    }
  };

  // Reset Filters
  const handleResetFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    setCategoryFilter('all');
    setStatusFilter('all');
    setStockStatusFilter('all');
    setFlagFilter('all');
    setSort('newest');
    setPage(1);
  };

  const isFilterActive =
    search !== '' ||
    categoryFilter !== 'all' ||
    statusFilter !== 'all' ||
    stockStatusFilter !== 'all' ||
    flagFilter !== 'all' ||
    sort !== 'newest';

  return (
    <div className="space-y-6 pb-12">
      {/* 1. Header */}
      <AdminPageHeader
        title="Manage Products"
        description="Full catalog control: add products, update prices, adjust stock levels & manage store flags."
      >
        <Link
          to="/admin/products/new"
          className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-1.5 transition-all"
        >
          <FiPlus className="w-4 h-4" />
          <span>Add New Product</span>
        </Link>
      </AdminPageHeader>

      {/* 2. Top Summary Analytics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <AdminStatCard
          label="Total Products"
          value={summary.totalProducts || 0}
          icon={FiShoppingBag}
          accent="slate"
        />
        <AdminStatCard
          label="Active"
          value={summary.activeProducts || 0}
          icon={FiCheckCircle}
          accent="emerald"
        />
        <AdminStatCard
          label="Inactive"
          value={summary.inactiveProducts || 0}
          icon={FiXCircle}
          accent="slate"
        />
        <AdminStatCard
          label="Out of Stock"
          value={summary.outOfStockProducts || 0}
          icon={FiAlertTriangle}
          accent={summary.outOfStockProducts > 0 ? 'rose' : 'slate'}
        />
      </div>

      {/* 3. Search, Filter & Sort Controls */}
      <div className="bg-white p-4 sm:p-5 rounded-3xl border border-gray-200 shadow-2xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          {/* Search Box */}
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

          {/* Status Filter */}
          <div>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="w-full p-2 bg-slate-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-slate-900 text-slate-800"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </select>
          </div>

          {/* Stock Filter */}
          <div>
            <select
              value={stockStatusFilter}
              onChange={(e) => {
                setStockStatusFilter(e.target.value);
                setPage(1);
              }}
              className="w-full p-2 bg-slate-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-slate-900 text-slate-800"
            >
              <option value="all">All Stock Levels</option>
              <option value="inStock">In Stock (&gt;5)</option>
              <option value="lowStock">Low Stock (1–5)</option>
              <option value="outOfStock">Out of Stock (0)</option>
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
              <option value="price_low">Price: Low to High</option>
              <option value="price_high">Price: High to Low</option>
              <option value="name_asc">Name: A–Z</option>
              <option value="name_desc">Name: Z–A</option>
              <option value="stock_low">Stock: Low to High</option>
            </select>
          </div>
        </div>

        {/* Active Filters Bar */}
        {isFilterActive && (
          <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs">
            <span className="text-slate-500 font-semibold">
              Showing filtered results for ({totalCount} items)
            </span>
            <button
              onClick={handleResetFilters}
              className="text-emerald-700 hover:text-emerald-800 font-bold underline flex items-center gap-1"
            >
              <FiRefreshCw className="w-3 h-3" /> Reset All Filters
            </button>
          </div>
        )}
      </div>

      {/* 4. Product List Content Area */}
      {loading ? (
        <AdminLoadingState message="Fetching products catalog..." />
      ) : error ? (
        <AdminErrorState title="Unable to load product list" message={error} onRetry={fetchProducts} />
      ) : products.length === 0 ? (
        <AdminEmptyState
          title={isFilterActive ? 'No matching products found' : 'No products in catalog yet'}
          message={
            isFilterActive
              ? 'Try changing your search terms or resetting filters.'
              : 'Start by adding your first product to Gaya Jii Mart catalog.'
          }
          action={
            isFilterActive ? (
              <button
                onClick={handleResetFilters}
                className="px-4 py-2 bg-slate-900 text-white font-bold text-xs rounded-xl"
              >
                Clear Search & Filters
              </button>
            ) : (
              <Link
                to="/admin/products/new"
                className="px-4 py-2 bg-emerald-600 text-white font-bold text-xs rounded-xl"
              >
                + Add First Product
              </Link>
            )
          }
        />
      ) : (
        <>
          {/* Desktop Product Table (hidden on mobile < 768px) */}
          <div className="hidden md:block bg-white rounded-3xl border border-gray-200 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 text-slate-500 uppercase font-bold bg-slate-50/70">
                    <th className="p-3.5 pl-5">Product</th>
                    <th className="p-3.5">SKU</th>
                    <th className="p-3.5">Category</th>
                    <th className="p-3.5">Pricing</th>
                    <th className="p-3.5">Stock</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Flags</th>
                    <th className="p-3.5 pr-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {products.map((p) => {
                    const hasDiscount = p.discountPrice && p.discountPrice < p.price;
                    const isOut = p.stockQuantity === 0;
                    const isLow = p.stockQuantity > 0 && p.stockQuantity <= (p.lowStockThreshold || 5);

                    return (
                      <tr key={p._id} className="hover:bg-slate-50/70 transition">
                        {/* Product Image & Title */}
                        <td className="p-3.5 pl-5">
                          <div className="flex items-center gap-3">
                            <img
                              src={p.images?.[0] || 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=300&q=80'}
                              alt={p.name}
                              onError={(e) => {
                                e.target.onerror = null;
                                e.target.src = 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=300&q=80';
                              }}
                              className="w-11 h-11 object-cover rounded-xl border border-gray-200 shrink-0 bg-slate-100"
                            />
                            <div className="min-w-0 max-w-xs">
                              <span className="font-bold text-slate-900 block truncate text-xs hover:text-emerald-700">
                                {p.name}
                              </span>
                              <span className="text-[10px] text-slate-400 font-medium block">
                                Brand: {p.brand || 'Gaya Jii Mart'} {p.unit ? `• ${p.weight || '1'} ${p.unit}` : ''}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* SKU */}
                        <td className="p-3.5 font-mono text-slate-600 font-bold">{p.sku}</td>

                        {/* Category */}
                        <td className="p-3.5">
                          <span className="font-semibold text-slate-700 block">{p.category?.name || 'Uncategorized'}</span>
                          {p.subcategory && <span className="text-[10px] text-slate-400 block">{p.subcategory}</span>}
                        </td>

                        {/* Pricing */}
                        <td className="p-3.5">
                          <div className="font-extrabold text-slate-900">
                            ₹{hasDiscount ? p.discountPrice : p.price}
                          </div>
                          {hasDiscount && (
                            <div className="text-[10px] text-slate-400 line-through font-semibold">
                              MRP ₹{p.price}
                            </div>
                          )}
                        </td>

                        {/* Stock Badge */}
                        <td className="p-3.5">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold inline-block ${
                              isOut
                                ? 'bg-rose-100 text-rose-800'
                                : isLow
                                ? 'bg-amber-100 text-amber-900'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {isOut ? 'Out of Stock' : `${p.stockQuantity} ${p.unit || 'units'}`}
                          </span>
                        </td>

                        {/* Status Toggle Badge */}
                        <td className="p-3.5">
                          <button
                            onClick={() => handleToggleStatusClick(p)}
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold transition-all ${
                              p.status === 'active'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                : 'bg-slate-100 text-slate-600 border border-slate-300 hover:bg-slate-200'
                            }`}
                            title="Click to toggle Active/Inactive"
                          >
                            {p.status === 'active' ? 'Active' : 'Inactive'}
                          </button>
                        </td>

                        {/* Flags */}
                        <td className="p-3.5 space-y-1">
                          {p.isFeatured && (
                            <span className="bg-blue-100 text-blue-900 font-bold px-2 py-0.5 rounded text-[10px] block w-fit">
                              Featured
                            </span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="p-3.5 pr-5 text-right space-x-1.5">
                          <button
                            onClick={() => navigate(`/admin/products/${p._id}/edit`)}
                            className="p-1.5 text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition"
                            title="Edit Product"
                          >
                            <FiEdit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteClick(p)}
                            className="p-1.5 text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                            title="Delete Product"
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

          {/* Mobile Product Cards View (< 768px) */}
          <div className="md:hidden space-y-3">
            {products.map((p) => {
              const hasDiscount = p.discountPrice && p.discountPrice < p.price;
              const isOut = p.stockQuantity === 0;

              return (
                <div
                  key={p._id}
                  className="bg-white rounded-2xl border border-gray-200 p-3.5 shadow-2xs space-y-3"
                >
                  <div className="flex gap-3">
                    <img
                      src={p.images?.[0] || 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=300&q=80'}
                      alt={p.name}
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=300&q=80';
                      }}
                      className="w-16 h-16 object-cover rounded-xl border border-gray-200 shrink-0 bg-slate-100"
                    />

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-start justify-between gap-1">
                        <h3 className="font-extrabold text-slate-900 text-xs truncate leading-snug">{p.name}</h3>
                        <button
                          onClick={() => handleToggleStatusClick(p)}
                          className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full shrink-0 ${
                            p.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {p.status === 'active' ? 'Active' : 'Inactive'}
                        </button>
                      </div>

                      <p className="text-[10px] text-slate-500 font-mono">SKU: {p.sku}</p>

                      <div className="flex items-center justify-between pt-0.5">
                        <div className="flex items-baseline gap-1.5">
                          <span className="font-extrabold text-sm text-slate-900">
                            ₹{hasDiscount ? p.discountPrice : p.price}
                          </span>
                          {hasDiscount && (
                            <span className="text-[10px] text-slate-400 line-through">MRP ₹{p.price}</span>
                          )}
                        </div>

                        <span
                          className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                            isOut ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-800'
                          }`}
                        >
                          Stock: {p.stockQuantity}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions Footer */}
                  <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs">
                    <span className="text-[10px] font-semibold text-slate-500">
                      {p.category?.name || 'Uncategorized'}
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => navigate(`/admin/products/${p._id}/edit`)}
                        className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-lg text-[11px] flex items-center gap-1"
                      >
                        <FiEdit2 className="w-3 h-3" /> Edit
                      </button>

                      <button
                        onClick={() => handleDeleteClick(p)}
                        className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-lg text-[11px] flex items-center gap-1"
                      >
                        <FiTrash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 5. Pagination Bar */}
          {totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <span className="text-xs text-slate-500 font-semibold">
                Page {page} of {totalPages} ({totalCount} total products)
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

      {/* 6. Confirmation Modal */}
      {confirmModal.isOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl relative">
            <h3 className="text-base font-extrabold text-slate-900">{confirmModal.title}</h3>
            <p className="text-xs text-slate-600 leading-relaxed">{confirmModal.message}</p>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                disabled={confirmModal.isSubmitting}
                onClick={() =>
                  setConfirmModal({
                    isOpen: false,
                    title: '',
                    message: '',
                    actionType: null,
                    productId: null,
                    isSubmitting: false
                  })
                }
                className="w-1/2 py-2.5 border border-gray-300 text-slate-700 rounded-xl font-bold text-xs hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={confirmModal.isSubmitting}
                onClick={executeConfirmAction}
                className={`w-1/2 py-2.5 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 ${
                  confirmModal.actionType === 'delete' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-slate-900 hover:bg-slate-800'
                }`}
              >
                {confirmModal.isSubmitting ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <span>Confirm Action</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
