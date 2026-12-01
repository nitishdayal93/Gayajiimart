import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import api from '../../services/api';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import AdminLoadingState from '../../components/admin/AdminLoadingState';
import AdminErrorState from '../../components/admin/AdminErrorState';
import {
  FiArrowLeft,
  FiSave,
  FiImage,
  FiPlus,
  FiTrash2,
  FiAlertCircle,
  FiCheck,
  FiStar,
  FiTag,
  FiInfo
} from 'react-icons/fi';

const UNITS = [
  { value: 'piece', label: 'Piece / Item' },
  { value: 'kg', label: 'Kilogram (kg)' },
  { value: 'g', label: 'Gram (g)' },
  { value: 'L', label: 'Litre (L)' },
  { value: 'ml', label: 'Millilitre (ml)' },
  { value: 'pack', label: 'Pack' },
  { value: 'box', label: 'Box' },
];

export default function ProductForm() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  // State
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  // Form State
  const [form, setForm] = useState({
    name: '',
    brand: 'Gaya Jii Mart',
    shortDescription: '',
    description: '',
    category: '',
    subcategory: '',
    sku: `GJM-${Date.now().toString().slice(-6)}`,
    price: '',
    discountPrice: '',
    unit: 'piece',
    weight: '1',
    stockQuantity: 10,
    lowStockThreshold: 5,
    taxGst: 0,
    images: ['https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=80'],
    status: 'active',
    isFeatured: false,
    isBestSeller: false,
    isNewArrival: false,
    isGayaSpecial: false,
    variants: [],
  });

  const [imageUrlInput, setImageUrlInput] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const uploadData = new FormData();
    uploadData.append('image', file);

    setIsUploading(true);
    setError(null);
    try {
      const res = await api.post('/admin/upload', uploadData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data.success && res.data.data?.url) {
        setForm((prev) => ({
          ...prev,
          images: [...prev.images, res.data.data.url]
        }));
        setFieldErrors((prev) => ({ ...prev, images: null }));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to upload image file');
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  // Fetch Categories & Product Data if Editing
  useEffect(() => {
    fetchInitialData();
  }, [id]);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch Categories for Product Form
      const catRes = await api.get('/admin/categories');
      if (catRes.data.success) {
        const catList = catRes.data.data || catRes.data.categories || [];
        setCategories(catList);
        if (!isEditing && catList.length > 0) {
          setForm((prev) => ({ ...prev, category: prev.category || catList[0]._id }));
        }
      }

      // Fetch Product if editing
      if (isEditing) {
        const prodRes = await api.get(`/products/${id}`);
        if (prodRes.data.success && prodRes.data.product) {
          const p = prodRes.data.product;
          setForm({
            name: p.name || '',
            brand: p.brand || 'Gaya Jii Mart',
            shortDescription: p.shortDescription || '',
            description: p.description || '',
            category: p.category?._id || p.category || '',
            subcategory: p.subcategory || '',
            sku: p.sku || '',
            price: p.price || '',
            discountPrice: p.discountPrice !== undefined ? p.discountPrice : '',
            unit: p.unit || 'piece',
            weight: p.weight || '1',
            stockQuantity: p.stockQuantity !== undefined ? p.stockQuantity : 10,
            lowStockThreshold: p.lowStockThreshold !== undefined ? p.lowStockThreshold : 5,
            taxGst: p.taxGst || 0,
            images: Array.isArray(p.images) && p.images.length > 0 ? p.images : [
              'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=80'
            ],
            status: p.status || 'active',
            isFeatured: Boolean(p.isFeatured),
            isBestSeller: Boolean(p.isBestSeller),
            isNewArrival: Boolean(p.isNewArrival),
            isGayaSpecial: Boolean(p.isGayaSpecial),
            variants: Array.isArray(p.variants) ? p.variants : [],
          });
        } else {
          setError('Product not found.');
        }
      }
    } catch (err) {
      console.error('fetchInitialData Error:', err);
      setError('Error loading form data. Please refresh.');
    } finally {
      setLoading(false);
    }
  };

  // Calculate Discount Percent
  const mrp = Number(form.price) || 0;
  const sellingPrice = form.discountPrice !== '' && form.discountPrice !== null ? Number(form.discountPrice) : mrp;
  const calculatedDiscountPercent = mrp > 0 && sellingPrice < mrp ? Math.round(((mrp - sellingPrice) / mrp) * 100) : 0;

  // Validation Check
  const validateForm = () => {
    const errors = {};

    if (!form.name.trim()) errors.name = 'Product name is required';
    if (!form.sku.trim()) errors.sku = 'SKU code is required';
    if (!form.category) errors.category = 'Please select a category';
    if (!form.description.trim()) errors.description = 'Product description is required';

    if (form.price === '' || form.price === null || Number(form.price) < 0) {
      errors.price = 'Valid MRP price is required';
    }

    if (form.discountPrice !== '' && form.discountPrice !== null) {
      if (Number(form.discountPrice) < 0) {
        errors.discountPrice = 'Discount price cannot be negative';
      }
      if (Number(form.discountPrice) > Number(form.price)) {
        errors.discountPrice = 'Selling price cannot be greater than MRP price';
      }
    }

    if (form.stockQuantity === '' || Number(form.stockQuantity) < 0) {
      errors.stockQuantity = 'Valid stock quantity is required';
    }

    if (!form.images || form.images.length === 0) {
      errors.images = 'At least one product image is required';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Add Image URL
  const handleAddImageUrl = () => {
    if (!imageUrlInput.trim()) return;
    setForm((prev) => ({
      ...prev,
      images: [...prev.images, imageUrlInput.trim()]
    }));
    setImageUrlInput('');
    setFieldErrors((prev) => ({ ...prev, images: null }));
  };

  // Remove Image
  const handleRemoveImage = (index) => {
    if (form.images.length <= 1) {
      alert('A product must have at least one image.');
      return;
    }
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index)
    }));
  };

  // Submit Handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    try {
      setSaving(true);
      setError(null);

      const payload = {
        ...form,
        name: form.name.trim(),
        sku: form.sku.trim().toUpperCase(),
        brand: form.brand.trim() || 'Gaya Jii Mart',
        shortDescription: form.shortDescription.trim(),
        description: form.description.trim(),
        price: Number(form.price),
        discountPrice: form.discountPrice !== '' && form.discountPrice !== null ? Number(form.discountPrice) : Number(form.price),
        stockQuantity: Number(form.stockQuantity),
        lowStockThreshold: Number(form.lowStockThreshold || 5),
        taxGst: Number(form.taxGst || 0),
        variants: form.variants.map(v => ({
          ...v,
          price: Number(v.price),
          discountPrice: v.discountPrice ? Number(v.discountPrice) : Number(v.price),
          stockQuantity: Number(v.stockQuantity)
        })),
      };

      if (isEditing) {
        await api.put(`/products/admin/${id}`, payload);
      } else {
        await api.post('/products/admin', payload);
      }

      navigate('/admin/products');
    } catch (err) {
      console.error('Submit Error:', err);
      const msg = err.response?.data?.message || 'Failed to save product. Please check form inputs.';
      setError(msg);

      if (err.response?.status === 409) {
        setFieldErrors((prev) => ({ ...prev, sku: msg }));
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <AdminLoadingState message="Loading product information..." />;
  }

  if (error && isEditing && !form.name) {
    return <AdminErrorState title="Unable to load product" message={error} onRetry={fetchInitialData} />;
  }

  return (
    <div className="space-y-6 pb-16 max-w-5xl mx-auto">
      {/* Page Header */}
      <div className="flex items-center justify-between gap-4 pb-2 border-b border-gray-200">
        <div className="flex items-center gap-3">
          <Link
            to="/admin/products"
            className="p-2 bg-white border border-gray-200 rounded-xl text-slate-700 hover:bg-slate-100 transition"
            title="Back to Product List"
          >
            <FiArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
              {isEditing ? `Edit Product: ${form.name}` : 'Add New Product'}
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              {isEditing ? 'Update product pricing, stock, category & flags' : 'Fill in the details to list a new product on Gaya Jii Mart'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSubmit}
          disabled={saving}
          className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-1.5 transition-all"
        >
          <FiSave className="w-4 h-4" />
          <span>{saving ? 'Saving...' : isEditing ? 'Update Product' : 'Save & Publish Product'}</span>
        </button>
      </div>

      {/* Main Form Alert */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-2xl flex items-start gap-3">
          <FiAlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6 text-xs">
        {/* SECTION A: Basic Information */}
        <div className="bg-white p-5 sm:p-6 rounded-3xl border border-gray-200 shadow-2xs space-y-4">
          <h2 className="text-sm font-extrabold text-slate-900 pb-2 border-b border-gray-100 flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-slate-900 text-amber-400 flex items-center justify-center text-xs">A</span>
            <span>Basic Product Information</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2 space-y-1">
              <label className="font-bold text-slate-700 block">Product Title / Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => {
                  setForm({ ...form, name: e.target.value });
                  setFieldErrors({ ...fieldErrors, name: null });
                }}
                placeholder="e.g. Fresh Red Organic Tomato"
                className={`w-full p-2.5 bg-slate-50 border rounded-xl text-xs font-semibold focus:bg-white text-slate-900 focus:outline-none ${
                  fieldErrors.name ? 'border-rose-500' : 'border-gray-200 focus:border-slate-900'
                }`}
              />
              {fieldErrors.name && <p className="text-[11px] font-bold text-rose-600">{fieldErrors.name}</p>}
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-700 block">Brand Name</label>
              <input
                type="text"
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                placeholder="Gaya Jii Mart"
                className="w-full p-2.5 bg-slate-50 border border-gray-200 rounded-xl text-xs font-semibold focus:bg-white text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="font-bold text-slate-700 block">Short Tagline / Highlight</label>
            <input
              type="text"
              value={form.shortDescription}
              onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
              placeholder="e.g. Farm fresh daily harvest from local Gaya farms"
              className="w-full p-2.5 bg-slate-50 border border-gray-200 rounded-xl text-xs font-semibold focus:bg-white text-slate-900 focus:outline-none focus:border-slate-900"
            />
          </div>

          <div className="space-y-1">
            <label className="font-bold text-slate-700 block">Full Description *</label>
            <textarea
              rows={4}
              required
              value={form.description}
              onChange={(e) => {
                setForm({ ...form, description: e.target.value });
                setFieldErrors({ ...fieldErrors, description: null });
              }}
              placeholder="Detailed description about ingredients, origin, quality, and usage..."
              className={`w-full p-2.5 bg-slate-50 border rounded-xl text-xs font-semibold focus:bg-white text-slate-900 focus:outline-none ${
                fieldErrors.description ? 'border-rose-500' : 'border-gray-200 focus:border-slate-900'
              }`}
            />
            {fieldErrors.description && <p className="text-[11px] font-bold text-rose-600">{fieldErrors.description}</p>}
          </div>
        </div>

        {/* SECTION B & C: Category & Pricing (2 Columns on Desktop) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* SECTION B: Category */}
          <div className="bg-white p-5 rounded-3xl border border-gray-200 shadow-2xs space-y-4">
            <h2 className="text-sm font-extrabold text-slate-900 pb-2 border-b border-gray-100 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-slate-900 text-amber-400 flex items-center justify-center text-xs">B</span>
              <span>Category Selection</span>
            </h2>

            <div className="space-y-1">
              <label className="font-bold text-slate-700 block">Main Category *</label>
              <select
                value={form.category}
                onChange={(e) => {
                  setForm({ ...form, category: e.target.value });
                  setFieldErrors({ ...fieldErrors, category: null });
                }}
                className={`w-full p-2.5 bg-slate-50 border rounded-xl text-xs font-bold focus:bg-white text-slate-900 focus:outline-none ${
                  fieldErrors.category ? 'border-rose-500' : 'border-gray-200 focus:border-slate-900'
                }`}
              >
                <option value="">Select Category</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.parentCategory ? `└─ ${c.name} (${typeof c.parentCategory === 'object' ? c.parentCategory.name : 'Subcategory'})` : c.name}
                  </option>
                ))}
              </select>
              {fieldErrors.category && <p className="text-[11px] font-bold text-rose-600">{fieldErrors.category}</p>}
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-700 block">Subcategory (Optional)</label>
              <input
                type="text"
                value={form.subcategory}
                onChange={(e) => setForm({ ...form, subcategory: e.target.value })}
                placeholder="e.g. Vegetables, Dairy, Spices"
                className="w-full p-2.5 bg-slate-50 border border-gray-200 rounded-xl text-xs font-semibold focus:bg-white text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          {/* SECTION C: Pricing */}
          <div className="bg-white p-5 rounded-3xl border border-gray-200 shadow-2xs space-y-4">
            <h2 className="text-sm font-extrabold text-slate-900 pb-2 border-b border-gray-100 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-slate-900 text-amber-400 flex items-center justify-center text-xs">C</span>
                <span>Pricing & Discount</span>
              </span>
              {calculatedDiscountPercent > 0 && (
                <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 font-extrabold text-[10px] rounded-full">
                  {calculatedDiscountPercent}% OFF
                </span>
              )}
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">MRP Price (₹) *</label>
                <input
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  value={form.price}
                  onChange={(e) => {
                    setForm({ ...form, price: e.target.value });
                    setFieldErrors({ ...fieldErrors, price: null, discountPrice: null });
                  }}
                  placeholder="100"
                  className={`w-full p-2.5 bg-slate-50 border rounded-xl text-xs font-extrabold focus:bg-white text-slate-900 focus:outline-none ${
                    fieldErrors.price ? 'border-rose-500' : 'border-gray-200 focus:border-slate-900'
                  }`}
                />
                {fieldErrors.price && <p className="text-[11px] font-bold text-rose-600">{fieldErrors.price}</p>}
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Selling Price (₹)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.discountPrice}
                  onChange={(e) => {
                    setForm({ ...form, discountPrice: e.target.value });
                    setFieldErrors({ ...fieldErrors, discountPrice: null });
                  }}
                  placeholder="80 (Leave blank if same as MRP)"
                  className={`w-full p-2.5 bg-slate-50 border rounded-xl text-xs font-extrabold focus:bg-white text-slate-900 focus:outline-none ${
                    fieldErrors.discountPrice ? 'border-rose-500' : 'border-gray-200 focus:border-slate-900'
                  }`}
                />
                {fieldErrors.discountPrice && <p className="text-[11px] font-bold text-rose-600">{fieldErrors.discountPrice}</p>}
              </div>
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-700 block">Applicable GST Tax (%)</label>
              <input
                type="number"
                min="0"
                max="28"
                value={form.taxGst}
                onChange={(e) => setForm({ ...form, taxGst: e.target.value })}
                placeholder="0"
                className="w-full p-2.5 bg-slate-50 border border-gray-200 rounded-xl text-xs font-semibold focus:bg-white text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>
        </div>

        {/* SECTION D & E: Product Details & Inventory (2 Columns on Desktop) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* SECTION D: Product Info */}
          <div className="bg-white p-5 rounded-3xl border border-gray-200 shadow-2xs space-y-4">
            <h2 className="text-sm font-extrabold text-slate-900 pb-2 border-b border-gray-100 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-slate-900 text-amber-400 flex items-center justify-center text-xs">D</span>
              <span>SKU & Unit Pack Info</span>
            </h2>

            <div className="space-y-1">
              <label className="font-bold text-slate-700 block">Unique SKU Code *</label>
              <input
                type="text"
                required
                value={form.sku}
                onChange={(e) => {
                  setForm({ ...form, sku: e.target.value.toUpperCase() });
                  setFieldErrors({ ...fieldErrors, sku: null });
                }}
                placeholder="GJM-TOM-001"
                className={`w-full p-2.5 bg-slate-50 border rounded-xl text-xs font-mono font-bold focus:bg-white text-slate-900 focus:outline-none ${
                  fieldErrors.sku ? 'border-rose-500' : 'border-gray-200 focus:border-slate-900'
                }`}
              />
              {fieldErrors.sku && <p className="text-[11px] font-bold text-rose-600">{fieldErrors.sku}</p>}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Unit Type</label>
                <select
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-gray-200 rounded-xl text-xs font-semibold focus:bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                >
                  {UNITS.map((u) => (
                    <option key={u.value} value={u.value}>
                      {u.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Pack Weight / Value</label>
                <input
                  type="text"
                  value={form.weight}
                  onChange={(e) => setForm({ ...form, weight: e.target.value })}
                  placeholder="e.g. 500g, 1kg, 1L"
                  className="w-full p-2.5 bg-slate-50 border border-gray-200 rounded-xl text-xs font-semibold focus:bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                />
              </div>
            </div>
          </div>

          {/* SECTION E: Inventory */}
          <div className="bg-white p-5 rounded-3xl border border-gray-200 shadow-2xs space-y-4">
            <h2 className="text-sm font-extrabold text-slate-900 pb-2 border-b border-gray-100 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-slate-900 text-amber-400 flex items-center justify-center text-xs">E</span>
              <span>Stock & Inventory Threshold</span>
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Stock Quantity *</label>
                <input
                  type="number"
                  required
                  min="0"
                  value={form.stockQuantity}
                  onChange={(e) => {
                    setForm({ ...form, stockQuantity: e.target.value });
                    setFieldErrors({ ...fieldErrors, stockQuantity: null });
                  }}
                  className={`w-full p-2.5 bg-slate-50 border rounded-xl text-xs font-extrabold focus:bg-white text-slate-900 focus:outline-none ${
                    fieldErrors.stockQuantity ? 'border-rose-500' : 'border-gray-200 focus:border-slate-900'
                  }`}
                />
                {fieldErrors.stockQuantity && <p className="text-[11px] font-bold text-rose-600">{fieldErrors.stockQuantity}</p>}
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Low Stock Alert Limit</label>
                <input
                  type="number"
                  min="0"
                  value={form.lowStockThreshold}
                  onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-gray-200 rounded-xl text-xs font-semibold focus:bg-white text-slate-900 focus:outline-none focus:border-slate-900"
                />
              </div>
            </div>
          </div>
        </div>

        {/* SECTION V: Product Variants */}
        <div className="bg-white p-5 rounded-3xl border border-gray-200 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-gray-100">
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-slate-900 text-amber-400 flex items-center justify-center text-xs">V</span>
              <span>Product Variants (Optional)</span>
            </h2>
            <button
              type="button"
              onClick={() => setForm(prev => ({ ...prev, variants: [...prev.variants, { unit: '', price: '', discountPrice: '', stockQuantity: 10, sku: '' }] }))}
              className="px-3 py-1.5 bg-emerald-100 text-emerald-800 hover:bg-emerald-200 text-xs font-bold rounded-lg transition flex items-center gap-1"
            >
              <FiPlus className="w-3.5 h-3.5" /> Add Variant
            </button>
          </div>
          
          {form.variants.length === 0 ? (
            <p className="text-xs text-gray-500 italic">No variants added. The product will use the base pricing and inventory.</p>
          ) : (
            <div className="space-y-4">
              {form.variants.map((variant, idx) => (
                <div key={idx} className="p-4 border border-gray-200 rounded-2xl bg-slate-50 relative grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Unit/Weight (e.g. 1 kg)</label>
                    <input
                      type="text"
                      required
                      value={variant.unit}
                      onChange={(e) => {
                        const newVariants = [...form.variants];
                        newVariants[idx].unit = e.target.value;
                        setForm({ ...form, variants: newVariants });
                      }}
                      className="w-full p-2 bg-white border border-gray-200 rounded-xl text-xs font-semibold focus:border-slate-900 focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">MRP (₹)</label>
                    <input
                      type="number"
                      required
                      min="0"
                      value={variant.price}
                      onChange={(e) => {
                        const newVariants = [...form.variants];
                        newVariants[idx].price = e.target.value;
                        setForm({ ...form, variants: newVariants });
                      }}
                      className="w-full p-2 bg-white border border-gray-200 rounded-xl text-xs font-semibold focus:border-slate-900 focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Selling Price (₹)</label>
                    <input
                      type="number"
                      min="0"
                      value={variant.discountPrice}
                      onChange={(e) => {
                        const newVariants = [...form.variants];
                        newVariants[idx].discountPrice = e.target.value;
                        setForm({ ...form, variants: newVariants });
                      }}
                      className="w-full p-2 bg-white border border-gray-200 rounded-xl text-xs font-semibold focus:border-slate-900 focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Stock</label>
                    <input
                      type="number"
                      required
                      min="0"
                      value={variant.stockQuantity}
                      onChange={(e) => {
                        const newVariants = [...form.variants];
                        newVariants[idx].stockQuantity = e.target.value;
                        setForm({ ...form, variants: newVariants });
                      }}
                      className="w-full p-2 bg-white border border-gray-200 rounded-xl text-xs font-semibold focus:border-slate-900 focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1 flex gap-2">
                    <div className="flex-1">
                      <label className="text-xs font-bold text-slate-700">SKU (Opt)</label>
                      <input
                        type="text"
                        value={variant.sku}
                        onChange={(e) => {
                          const newVariants = [...form.variants];
                          newVariants[idx].sku = e.target.value;
                          setForm({ ...form, variants: newVariants });
                        }}
                        className="w-full p-2 bg-white border border-gray-200 rounded-xl text-xs font-semibold focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const newVariants = form.variants.filter((_, i) => i !== idx);
                        setForm({ ...form, variants: newVariants });
                      }}
                      className="mt-5 p-2 bg-rose-100 text-rose-600 rounded-xl hover:bg-rose-200 transition"
                      title="Remove Variant"
                    >
                      <FiTrash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* SECTION F: Images */}
        <div className="bg-white p-5 sm:p-6 rounded-3xl border border-gray-200 shadow-2xs space-y-4">
          <h2 className="text-sm font-extrabold text-slate-900 pb-2 border-b border-gray-100 flex items-center justify-between">
            <span className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-slate-900 text-amber-400 flex items-center justify-center text-xs">F</span>
              <span>Product Images & Upload</span>
            </span>
            <span className="text-[11px] text-slate-500 font-medium">Upload file or paste URL</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* File Upload Box */}
            <div className="flex items-center gap-2 p-3 bg-slate-50 border border-dashed border-gray-300 rounded-2xl">
              <label className="flex-1 cursor-pointer flex items-center gap-2 text-xs font-bold text-slate-700 hover:text-slate-900">
                <FiImage className="w-4 h-4 text-emerald-600" />
                <span>{isUploading ? 'Uploading Image...' : 'Upload Image File'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  disabled={isUploading}
                  className="hidden"
                />
              </label>
              {isUploading && <span className="text-[10px] font-bold text-emerald-600 animate-pulse">Uploading...</span>}
            </div>

            {/* URL Input Box */}
            <div className="flex gap-2">
              <input
                type="url"
                placeholder="Paste image URL (https://...)"
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                className="flex-1 p-2.5 bg-slate-50 border border-gray-200 rounded-xl text-xs font-semibold focus:bg-white text-slate-900 focus:outline-none focus:border-slate-900"
              />
              <button
                type="button"
                onClick={handleAddImageUrl}
                className="px-3.5 py-2.5 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition flex items-center gap-1.5 shrink-0 text-xs"
              >
                <FiPlus className="w-4 h-4" /> Add URL
              </button>
            </div>
          </div>
          {fieldErrors.images && <p className="text-[11px] font-bold text-rose-600">{fieldErrors.images}</p>}

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 pt-2">
            {form.images.map((url, idx) => (
              <div key={idx} className="relative group rounded-2xl border border-gray-200 overflow-hidden bg-slate-100">
                <img
                  src={url}
                  alt={`Product Image ${idx + 1}`}
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=300&q=80';
                  }}
                  className="w-full h-24 object-cover"
                />
                {idx === 0 && (
                  <span className="absolute top-1 left-1 bg-amber-500 text-slate-950 font-extrabold text-[9px] px-1.5 py-0.5 rounded-md shadow-xs">
                    Primary
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => handleRemoveImage(idx)}
                  className="absolute top-1 right-1 bg-rose-600 text-white p-1 rounded-lg opacity-90 hover:opacity-100 shadow-xs"
                  title="Remove Image"
                >
                  <FiTrash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* SECTION G: Visibility & Flags */}
        <div className="bg-white p-5 sm:p-6 rounded-3xl border border-gray-200 shadow-2xs space-y-4">
          <h2 className="text-sm font-extrabold text-slate-900 pb-2 border-b border-gray-100 flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-slate-900 text-amber-400 flex items-center justify-center text-xs">G</span>
            <span>Product Visibility & Store Badges</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <label className="p-3 bg-slate-50 border border-gray-200 rounded-2xl flex items-center gap-2.5 cursor-pointer hover:bg-slate-100 transition">
              <input
                type="checkbox"
                checked={form.status === 'active'}
                onChange={(e) => setForm({ ...form, status: e.target.checked ? 'active' : 'inactive' })}
                className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
              />
              <span className="font-extrabold text-slate-900">Active (Published)</span>
            </label>

            <label className="p-3 bg-slate-50 border border-gray-200 rounded-2xl flex items-center gap-2.5 cursor-pointer hover:bg-slate-100 transition">
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
              />
              <span className="font-extrabold text-slate-900">Featured Product</span>
            </label>

            <label className="p-3 bg-slate-50 border border-gray-200 rounded-2xl flex items-center gap-2.5 cursor-pointer hover:bg-slate-100 transition">
              <input
                type="checkbox"
                checked={form.isBestSeller}
                onChange={(e) => setForm({ ...form, isBestSeller: e.target.checked })}
                className="w-4 h-4 text-purple-600 rounded focus:ring-purple-500"
              />
              <span className="font-extrabold text-slate-900">Bestseller</span>
            </label>

            <label className="p-3 bg-slate-50 border border-gray-200 rounded-2xl flex items-center gap-2.5 cursor-pointer hover:bg-slate-100 transition">
              <input
                type="checkbox"
                checked={form.isNewArrival}
                onChange={(e) => setForm({ ...form, isNewArrival: e.target.checked })}
                className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
              />
              <span className="font-extrabold text-slate-900">New Arrival</span>
            </label>
          </div>
        </div>

        {/* Submit Actions Footer */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200">
          <Link
            to="/admin/products"
            className="px-6 py-2.5 border border-gray-300 rounded-xl font-bold text-slate-700 hover:bg-slate-100 transition"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-1.5 transition-all"
          >
            <FiSave className="w-4 h-4" />
            <span>{saving ? 'Saving...' : isEditing ? 'Update Product' : 'Save & Publish Product'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
