import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import SEO from '../../components/SEO';
import {
  FiPlus,
  FiSearch,
  FiEdit,
  FiTrash2,
  FiCheckCircle,
  FiXCircle,
  FiFolder,
  FiAlertTriangle,
  FiX,
  FiRefreshCw
} from 'react-icons/fi';

const CategoryList = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Delete modal state
  const [deleteModal, setDeleteModal] = useState({ open: false, category: null });
  const [isDeleting, setIsDeleting] = useState(false);

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 400);

    return () => clearTimeout(handler);
  }, [search]);

  const fetchCategories = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const response = await api.get('/admin/categories', {
        params: { search: debouncedSearch },
      });
      if (response.data.success) {
        setCategories(response.data.data);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to load categories');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, [debouncedSearch]);

  const handleToggleStatus = async (id, currentStatus) => {
    try {
      const response = await api.patch(`/admin/categories/${id}/status`);
      if (response.data.success) {
        setSuccessMsg(`Status updated for category.`);
        setTimeout(() => setSuccessMsg(''), 3000);
        fetchCategories();
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to update category status');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteModal.category) return;
    setIsDeleting(true);
    setErrorMsg('');
    try {
      const response = await api.delete(`/admin/categories/${deleteModal.category._id}`);
      if (response.data.success) {
        setSuccessMsg(response.data.message);
        setTimeout(() => setSuccessMsg(''), 3000);
        setDeleteModal({ open: false, category: null });
        fetchCategories();
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to delete category');
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredCategories = categories.filter((cat) => {
    if (statusFilter === 'all') return true;
    return cat.status === statusFilter;
  });

  return (
    <div className="py-4 space-y-6">
      <SEO title="Category Management" description="Admin category and subcategory management portal." />

      <div>
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-[#400849] uppercase tracking-tight">
              Category Management
            </h1>
            <p className="text-xs sm:text-sm text-[#400849]/70 mt-1 font-medium">
              Create, edit, search and structure marketplace categories & subcategories
            </p>
          </div>

          <Link
            to="/admin/categories/new"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#FF5A0A] hover:bg-[#E04D05] text-white font-black rounded-xl text-xs transition-all shadow-md min-h-[44px] active:scale-95"
          >
            <FiPlus className="w-4 h-4" />
            <span>Add New Category</span>
          </Link>
        </div>

        {/* Notifications */}
        {successMsg && (
          <div className="mb-4 p-3.5 bg-[#F8EEF6] border border-[#E7B0DE] text-[#400849] text-xs font-bold rounded-xl flex items-center justify-between">
            <span>{successMsg}</span>
            <button onClick={() => setSuccessMsg('')}><FiX /></button>
          </div>
        )}

        {errorMsg && (
          <div className="mb-4 p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs font-bold rounded-xl flex items-center justify-between">
            <span>{errorMsg}</span>
            <button onClick={() => setErrorMsg('')}><FiX /></button>
          </div>
        )}

        {/* Search & Filter Bar */}
        <div className="bg-white p-4 rounded-2xl border border-[#E7B0DE]/70 shadow-2xs mb-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          
          {/* Search Input */}
          <div className="relative flex-1">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">
              <FiSearch className="w-4 h-4" />
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search categories by name or slug..."
              className="w-full pl-10 pr-10 py-2.5 bg-[#F8EEF6] border border-[#E7B0DE] rounded-xl text-xs sm:text-sm text-[#400849] font-medium focus:outline-none focus:border-[#400849] focus:bg-white transition-all"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#400849]/50 hover:text-[#400849] p-1"
              >
                <FiX className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#400849] font-bold whitespace-nowrap">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 bg-white border border-[#E7B0DE] rounded-xl text-xs font-bold text-[#400849] focus:outline-none focus:border-[#400849]"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </select>
          </div>

        </div>

        {/* Categories Directory Table */}
        <div className="bg-white rounded-3xl border border-[#E7B0DE]/70 shadow-2xs overflow-hidden">
          {loading ? (
            <div className="py-16 text-center">
              <div className="w-8 h-8 border-4 border-[#FF5A0A] border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
              <p className="text-xs text-[#400849]/70 font-bold">Loading categories...</p>
            </div>
          ) : filteredCategories.length === 0 ? (
            <div className="py-16 text-center px-4">
              <FiFolder className="w-12 h-12 text-[#E7B0DE] mx-auto mb-3" />
              <h3 className="text-base font-bold text-[#400849]">No Categories Found</h3>
              <p className="text-xs text-[#400849]/60 mt-1 max-w-sm mx-auto">
                {search ? `No categories matching "${search}". Try clearing search filter.` : 'No categories available in database.'}
              </p>
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="mt-4 px-4 py-2 bg-[#F8EEF6] hover:bg-[#F3D9EE] text-[#400849] font-bold rounded-xl text-xs"
                >
                  Clear Search Filter
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[700px]">
                <thead>
                  <tr className="border-b border-[#E7B0DE]/40 text-[11px] uppercase text-[#400849]/60 font-black bg-[#F8EEF6]">
                    <th className="py-3.5 px-4">Category Name</th>
                    <th className="py-3.5 px-4">Parent Category</th>
                    <th className="py-3.5 px-4">Products</th>
                    <th className="py-3.5 px-4">Subcategories</th>
                    <th className="py-3.5 px-4">Order</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-xs">
                  {filteredCategories.map((cat) => (
                    <tr key={cat._id} className="hover:bg-[#F8EEF6]/50 transition-colors">
                      
                      {/* Name & Slug */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-[#F8EEF6] text-[#FF5A0A] flex items-center justify-center font-black text-sm shrink-0 border border-[#E7B0DE]">
                            {cat.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <Link to={`/category/${cat.slug}`} className="font-bold text-[#400849] hover:text-[#FF5A0A] transition-colors">
                              {cat.name}
                            </Link>
                            <span className="block text-[11px] text-[#400849]/50 font-mono mt-0.5">
                              /{cat.slug}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Parent Category */}
                      <td className="py-3.5 px-4 text-gray-600">
                        {cat.parentCategory ? (
                          <span className="inline-flex items-center gap-1 bg-gray-100 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-gray-700">
                            {cat.parentCategory.name}
                          </span>
                        ) : (
                          <span className="text-gray-300 font-mono">—</span>
                        )}
                      </td>

                      {/* Products Placeholder */}
                      <td className="py-3.5 px-4 text-[#400849]/40 font-mono">
                        —
                      </td>

                      {/* Subcategories count */}
                      <td className="py-3.5 px-4 text-[#400849] font-medium">
                        {cat.subcategoriesCount > 0 ? (
                          <span className="text-[#400849] font-bold bg-[#F8EEF6] px-2.5 py-0.5 rounded-full text-[11px] border border-[#E7B0DE]">
                            {cat.subcategoriesCount} Subcategories
                          </span>
                        ) : (
                          <span className="text-gray-400 text-[11px]">0 Subcategories</span>
                        )}
                      </td>

                      {/* Display Order */}
                      <td className="py-3.5 px-4 font-mono font-semibold text-gray-700">
                        #{cat.displayOrder || 0}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(cat._id, cat.status)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold transition-all ${
                            cat.status === 'active'
                              ? 'bg-[#F8EEF6] text-[#400849] hover:bg-[#F3D9EE] border border-[#E7B0DE]'
                              : 'bg-gray-100 text-gray-600 hover:bg-gray-200 border border-gray-200'
                          }`}
                        >
                          {cat.status === 'active' ? (
                            <>
                              <FiCheckCircle className="w-3.5 h-3.5 text-[#FF5A0A]" />
                              <span>Active</span>
                            </>
                          ) : (
                            <>
                              <FiXCircle className="w-3.5 h-3.5 text-gray-400" />
                              <span>Inactive</span>
                            </>
                          )}
                        </button>
                      </td>

                      {/* Action Buttons */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            to={`/admin/categories/${cat._id}/edit`}
                            className="p-2 text-gray-600 hover:text-[#FF5A0A] hover:bg-[#F8EEF6] rounded-lg transition-colors"
                            title="Edit Category"
                          >
                            <FiEdit className="w-4 h-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => setDeleteModal({ open: true, category: cat })}
                            className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete Category"
                          >
                            <FiTrash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>

                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>

      {/* Delete Confirmation Modal */}
      {deleteModal.open && deleteModal.category && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-gray-200 space-y-4">
            
            <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center text-xl font-bold">
              <FiAlertTriangle />
            </div>

            <div>
              <h3 className="text-xl font-bold text-gray-900">Delete Category?</h3>
              <p className="text-xs text-gray-600 mt-1">
                Are you sure you want to delete <strong className="text-gray-900">"{deleteModal.category.name}"</strong>? This action cannot be undone.
              </p>
            </div>

            {deleteModal.category.subcategoriesCount > 0 && (
              <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 text-xs rounded-xl font-medium">
                ⚠️ This category contains {deleteModal.category.subcategoriesCount} subcategory(ies). Move or delete subcategories first before deleting this category.
              </div>
            )}

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteModal({ open: false, category: null })}
                className="flex-1 py-2.5 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-xl text-xs transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting || deleteModal.category.subcategoriesCount > 0}
                onClick={handleDeleteConfirm}
                className="flex-1 py-2.5 px-4 bg-red-600 hover:bg-red-700 disabled:bg-gray-300 text-white font-bold rounded-xl text-xs transition-all shadow-sm"
              >
                {isDeleting ? 'Deleting...' : 'Delete Category'}
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default CategoryList;
