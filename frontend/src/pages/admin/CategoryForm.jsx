import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import api from '../../services/api';
import SEO from '../../components/SEO';
import { FiArrowLeft, FiSave, FiAlertCircle, FiImage } from 'react-icons/fi';

const CategoryForm = () => {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    parentCategory: '',
    image: '',
    displayOrder: 0,
    status: 'active',
  });

  const [parentOptions, setParentOptions] = useState([]);
  const [loading, setLoading] = useState(isEditMode);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Fetch parent categories options & current category details if edit mode
  useEffect(() => {
    const fetchData = async () => {
      try {
        const parentsRes = await api.get('/admin/categories');
        if (parentsRes.data.success) {
          // Filter out current category if in edit mode to prevent self-parenting
          const validParents = parentsRes.data.data.filter(
            (cat) => !isEditMode || cat._id !== id
          );
          setParentOptions(validParents);
        }

        if (isEditMode) {
          const currentCat = parentsRes.data.data.find((c) => c._id === id);
          if (currentCat) {
            setFormData({
              name: currentCat.name || '',
              description: currentCat.description || '',
              parentCategory: currentCat.parentCategory?._id || '',
              image: currentCat.image || '',
              displayOrder: currentCat.displayOrder || 0,
              status: currentCat.status || 'active',
            });
          } else {
            setErrorMsg('Category not found');
          }
        }
      } catch (err) {
        setErrorMsg(err.response?.data?.message || 'Failed to fetch form details');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id, isEditMode]);

  const [isUploading, setIsUploading] = useState(false);

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const uploadData = new FormData();
    uploadData.append('image', file);

    setIsUploading(true);
    setErrorMsg('');
    try {
      const res = await api.post('/admin/upload', uploadData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data.success) {
        setFormData((prev) => ({ ...prev, image: res.data.data.url }));
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to upload image');
    } finally {
      setIsUploading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    setErrorMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setErrorMsg('Category Name is required');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');

    try {
      if (isEditMode) {
        await api.put(`/admin/categories/${id}`, formData);
      } else {
        await api.post('/admin/categories', formData);
      }
      navigate('/admin/categories');
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to save category');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center">
        <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        <p className="text-xs text-gray-500 font-semibold">Loading category form...</p>
      </div>
    );
  }

  return (
    <div className="py-8 bg-gray-50 min-h-[85vh]">
      <SEO
        title={isEditMode ? 'Edit Category' : 'Add New Category'}
        description="Admin portal category form for Gaya Jii Mart."
      />

      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Back Link */}
        <Link
          to="/admin/categories"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-emerald-600 mb-6 transition-colors"
        >
          <FiArrowLeft />
          <span>Back to Categories Directory</span>
        </Link>

        {/* Card */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-200 shadow-xs">
          
          <div className="mb-6 pb-4 border-b border-gray-100">
            <h1 className="text-2xl font-extrabold text-gray-900">
              {isEditMode ? 'Edit Category' : 'Create New Category'}
            </h1>
            <p className="text-xs text-gray-500 mt-1">
              Configure category details, parent hierarchy, display order, and status
            </p>
          </div>

          {errorMsg && (
            <div className="mb-6 p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-start gap-2.5">
              <FiAlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-500" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            
            {/* Category Name */}
            <div>
              <label htmlFor="cat-name" className="block text-xs font-semibold text-gray-700 mb-1">
                Category Name <span className="text-red-500">*</span>
              </label>
              <input
                id="cat-name"
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g. Organic Products or Mobile Phones"
                required
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:bg-white transition-all"
              />
            </div>

            {/* Parent Category Selector */}
            <div>
              <label htmlFor="cat-parent" className="block text-xs font-semibold text-gray-700 mb-1">
                Parent Category (Optional)
              </label>
              <select
                id="cat-parent"
                name="parentCategory"
                value={formData.parentCategory}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500"
              >
                <option value="">None (Set as Main Top-Level Category)</option>
                {parentOptions.map((parent) => (
                  <option key={parent._id} value={parent._id}>
                    {parent.name} {parent.parentCategory ? `(Subcategory of ${parent.parentCategory.name})` : ''}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-gray-400 mt-1">
                Select a parent category if this is a subcategory (e.g. Mobile Accessories under Electronics).
              </p>
            </div>

            {/* Description */}
            <div>
              <label htmlFor="cat-description" className="block text-xs font-semibold text-gray-700 mb-1">
                Description
              </label>
              <textarea
                id="cat-description"
                name="description"
                rows={3}
                value={formData.description}
                onChange={handleChange}
                placeholder="Brief summary of products included in this category..."
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:bg-white transition-all"
              ></textarea>
            </div>

            {/* Image URL & File Upload */}
            <div>
              <label htmlFor="cat-image" className="block text-xs font-semibold text-gray-700 mb-1">
                Category Image (URL or Direct Upload)
              </label>
              <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                <input
                  id="cat-image"
                  type="text"
                  name="image"
                  value={formData.image}
                  onChange={handleChange}
                  placeholder="https://example.com/category-image.jpg"
                  className="flex-1 px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:bg-white transition-all w-full"
                />

                <div className="flex items-center gap-2 shrink-0">
                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold rounded-xl text-xs transition-all min-h-[44px]">
                    {isUploading ? (
                      <div className="w-4 h-4 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <span>Upload Image</span>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>

                  <div className="w-11 h-11 rounded-xl bg-gray-100 border border-gray-200 flex items-center justify-center shrink-0 overflow-hidden">
                    {formData.image ? (
                      <img src={formData.image} alt="Preview" className="w-full h-full object-cover" onError={(e) => { e.target.style.display = 'none'; }} />
                    ) : (
                      <FiImage className="text-gray-400" />
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Grid for Display Order & Status */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cat-order" className="block text-xs font-semibold text-gray-700 mb-1">
                  Display Order
                </label>
                <input
                  id="cat-order"
                  type="number"
                  name="displayOrder"
                  value={formData.displayOrder}
                  onChange={handleChange}
                  min={0}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:bg-white transition-all"
                />
                <p className="text-[11px] text-gray-400 mt-1">Lower numbers appear first on customer site.</p>
              </div>

              <div>
                <label htmlFor="cat-status" className="block text-xs font-semibold text-gray-700 mb-1">
                  Status
                </label>
                <select
                  id="cat-status"
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500"
                >
                  <option value="active">Active (Visible on Website)</option>
                  <option value="inactive">Inactive (Hidden from Website)</option>
                </select>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-3 pt-4 border-t border-gray-100">
              <Link
                to="/admin/categories"
                className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-xl text-xs transition-all"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-all shadow-sm min-h-[44px]"
              >
                {isSubmitting ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <FiSave className="w-4 h-4" />
                    <span>{isEditMode ? 'Update Category' : 'Create Category'}</span>
                  </>
                )}
              </button>
            </div>

          </form>

        </div>

      </div>
    </div>
  );
};

export default CategoryForm;
