import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import AdminLoadingState from '../../components/admin/AdminLoadingState';
import {
  FiArrowLeft,
  FiSave,
  FiTag,
  FiPercent,
  FiCalendar,
  FiUsers,
  FiCheckSquare,
  FiAlertCircle
} from 'react-icons/fi';

export default function CouponForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditMode = Boolean(id);

  const [loading, setLoading] = useState(isEditMode);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Loaded choices
  const [allProducts, setAllProducts] = useState([]);
  const [allCategories, setAllCategories] = useState([]);

  // Form State
  const [formData, setFormData] = useState({
    code: '',
    description: '',
    discountType: 'PERCENTAGE',
    discountValue: 10,
    minOrderAmount: 0,
    maxDiscountAmount: 0,
    usageLimit: 0,
    perCustomerUsageLimit: 1,
    applicableProducts: [],
    applicableCategories: [],
    firstOrderOnly: false,
    startDate: new Date().toISOString().slice(0, 16),
    expiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
    isActive: true
  });

  useEffect(() => {
    fetchOptions();
    if (isEditMode) {
      fetchCouponDetails();
    }
  }, [id]);

  const fetchOptions = async () => {
    try {
      const [prodRes, catRes] = await Promise.all([
        api.get('/products'),
        api.get('/categories')
      ]);

      if (prodRes.data.success) {
        setAllProducts(prodRes.data.products || prodRes.data.data || []);
      }
      if (catRes.data.success) {
        setAllCategories(catRes.data.data || catRes.data.categories || []);
      }
    } catch (err) {
      console.error('Error fetching options:', err);
    }
  };

  const fetchCouponDetails = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get(`/admin/coupons/${id}`);
      if (res.data.success) {
        const c = res.data.coupon;
        setFormData({
          code: c.code || '',
          description: c.description || '',
          discountType: (c.discountType || 'PERCENTAGE').toUpperCase(),
          discountValue: c.discountValue || 0,
          minOrderAmount: c.minOrderAmount || 0,
          maxDiscountAmount: c.maxDiscountAmount || 0,
          usageLimit: c.usageLimit || 0,
          perCustomerUsageLimit: c.perCustomerUsageLimit !== undefined ? c.perCustomerUsageLimit : 1,
          applicableProducts: Array.isArray(c.applicableProducts) ? c.applicableProducts.map(p => typeof p === 'object' ? p._id : p) : [],
          applicableCategories: Array.isArray(c.applicableCategories) ? c.applicableCategories.map(cat => typeof cat === 'object' ? cat._id : cat) : [],
          firstOrderOnly: Boolean(c.firstOrderOnly),
          startDate: c.startDate ? new Date(c.startDate).toISOString().slice(0, 16) : new Date().toISOString().slice(0, 16),
          expiryDate: c.expiryDate ? new Date(c.expiryDate).toISOString().slice(0, 16) : '',
          isActive: c.isActive !== undefined ? c.isActive : true
        });
      }
    } catch (err) {
      console.error('Error fetching coupon detail:', err);
      setError(err.response?.data?.message || 'Coupon not found');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Frontend Validations
    if (!formData.code.trim()) {
      setError('Coupon code is required');
      return;
    }

    if (formData.discountValue < 0) {
      setError('Discount value cannot be negative');
      return;
    }

    if (formData.discountType === 'PERCENTAGE' && formData.discountValue > 100) {
      setError('Percentage discount value cannot exceed 100%');
      return;
    }

    if (!formData.expiryDate) {
      setError('Expiry date is required');
      return;
    }

    if (new Date(formData.expiryDate) <= new Date(formData.startDate)) {
      setError('Expiry date must be after start date');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        ...formData,
        code: formData.code.trim().toUpperCase(),
        discountValue: Number(formData.discountValue),
        minOrderAmount: Number(formData.minOrderAmount),
        maxDiscountAmount: Number(formData.maxDiscountAmount),
        usageLimit: Number(formData.usageLimit),
        perCustomerUsageLimit: Number(formData.perCustomerUsageLimit)
      };

      if (isEditMode) {
        await api.put(`/admin/coupons/${id}`, payload);
      } else {
        await api.post('/admin/coupons', payload);
      }

      navigate('/admin/coupons');
    } catch (err) {
      console.error('Save Coupon Error:', err);
      setError(err.response?.data?.message || 'Error saving coupon');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <AdminLoadingState message="Loading coupon details..." />;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Back Button & Header */}
      <div className="space-y-2">
        <button
          onClick={() => navigate('/admin/coupons')}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 transition-colors"
        >
          <FiArrowLeft /> Back to Coupons
        </button>

        <AdminPageHeader
          title={isEditMode ? `Edit Coupon '${formData.code}'` : 'Create New Coupon'}
          description={isEditMode ? 'Modify promotional offer rules and conditions.' : 'Add a new promotional promo code for store checkout.'}
        />
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2">
          <FiAlertCircle className="text-base shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Main Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* SECTION 1: BASIC INFORMATION */}
        <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
            <FiTag className="text-emerald-600 text-lg" />
            <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wide">
              Basic Information
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Coupon Promo Code <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. GAYA100"
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                className="w-full p-2.5 text-xs font-mono font-bold uppercase tracking-wider border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
              />
              <p className="text-[10px] text-gray-400 mt-1">Codes are automatically converted to uppercase.</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Name / Description
              </label>
              <input
                type="text"
                placeholder="e.g. Special Festival Offer ₹100 Off"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full p-2.5 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>
          </div>
        </div>

        {/* SECTION 2: DISCOUNT SETTINGS */}
        <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
            <FiPercent className="text-emerald-600 text-lg" />
            <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wide">
              Discount Settings
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Discount Type <span className="text-rose-500">*</span>
              </label>
              <select
                value={formData.discountType}
                onChange={(e) => setFormData({ ...formData, discountType: e.target.value })}
                className="w-full p-2.5 text-xs font-bold border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none bg-white"
              >
                <option value="PERCENTAGE">Percentage (%)</option>
                <option value="FIXED">Fixed Amount (₹)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Discount Value <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                placeholder={formData.discountType === 'PERCENTAGE' ? 'e.g. 10 (%)' : 'e.g. 100 (₹)'}
                value={formData.discountValue}
                onChange={(e) => setFormData({ ...formData, discountValue: e.target.value })}
                className="w-full p-2.5 text-xs font-bold border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Max Discount Cap (₹)
              </label>
              <input
                type="number"
                min="0"
                placeholder="0 = No maximum cap"
                value={formData.maxDiscountAmount}
                onChange={(e) => setFormData({ ...formData, maxDiscountAmount: e.target.value })}
                className="w-full p-2.5 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
              />
              <p className="text-[10px] text-gray-400 mt-1">Useful for percentage discounts (0 = No cap).</p>
            </div>
          </div>
        </div>

        {/* SECTION 3: CONDITIONS & RESTRICTIONS */}
        <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
            <FiCheckSquare className="text-emerald-600 text-lg" />
            <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wide">
              Conditions & Restrictions
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Minimum Order Value (₹)
              </label>
              <input
                type="number"
                min="0"
                placeholder="0 = No minimum order"
                value={formData.minOrderAmount}
                onChange={(e) => setFormData({ ...formData, minOrderAmount: e.target.value })}
                className="w-full p-2.5 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>

            <div className="flex items-center pt-5">
              <label className="relative flex items-center gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={formData.firstOrderOnly}
                  onChange={(e) => setFormData({ ...formData, firstOrderOnly: e.target.checked })}
                  className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-gray-300"
                />
                <span className="text-xs font-bold text-slate-800">
                  First Order Only (Valid for new customers only)
                </span>
              </label>
            </div>

            {/* Applicable Products picker */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Restrict to Specific Products (Optional)
              </label>
              <select
                multiple
                size={4}
                value={formData.applicableProducts}
                onChange={(e) => {
                  const options = Array.from(e.target.selectedOptions, (option) => option.value);
                  setFormData({ ...formData, applicableProducts: options });
                }}
                className="w-full p-2 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none bg-white"
              >
                {allProducts.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name} (SKU: {p.sku})
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-gray-400 mt-1">Hold Ctrl/Cmd to select multiple products. Leave unselected for all products.</p>
            </div>

            {/* Applicable Categories picker */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Restrict to Specific Categories (Optional)
              </label>
              <select
                multiple
                size={4}
                value={formData.applicableCategories}
                onChange={(e) => {
                  const options = Array.from(e.target.selectedOptions, (option) => option.value);
                  setFormData({ ...formData, applicableCategories: options });
                }}
                className="w-full p-2 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none bg-white"
              >
                {allCategories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-gray-400 mt-1">Hold Ctrl/Cmd to select multiple categories. Leave unselected for all categories.</p>
            </div>
          </div>
        </div>

        {/* SECTION 4: USAGE LIMITS */}
        <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
            <FiUsers className="text-emerald-600 text-lg" />
            <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wide">
              Usage Limits
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Total Storewide Usage Limit
              </label>
              <input
                type="number"
                min="0"
                placeholder="0 = Unlimited overall uses"
                value={formData.usageLimit}
                onChange={(e) => setFormData({ ...formData, usageLimit: e.target.value })}
                className="w-full p-2.5 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
              />
              <p className="text-[10px] text-gray-400 mt-1">0 means unlimited total uses across all customers.</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Per-Customer Usage Limit
              </label>
              <input
                type="number"
                min="0"
                placeholder="1 = Default (1 use per customer)"
                value={formData.perCustomerUsageLimit}
                onChange={(e) => setFormData({ ...formData, perCustomerUsageLimit: e.target.value })}
                className="w-full p-2.5 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
              />
              <p className="text-[10px] text-gray-400 mt-1">0 means unlimited uses per individual customer account.</p>
            </div>
          </div>
        </div>

        {/* SECTION 5: VALIDITY PERIOD */}
        <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
            <FiCalendar className="text-emerald-600 text-lg" />
            <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wide">
              Validity Period
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Start Date & Time <span className="text-rose-500">*</span>
              </label>
              <input
                type="datetime-local"
                required
                value={formData.startDate}
                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                className="w-full p-2.5 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Expiry / End Date & Time <span className="text-rose-500">*</span>
              </label>
              <input
                type="datetime-local"
                required
                value={formData.expiryDate}
                onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                className="w-full p-2.5 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>
          </div>
        </div>

        {/* SECTION 6: ACCOUNT STATUS & SAVE ACTIONS */}
        <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-4">
          <label className="relative flex items-center gap-3 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={formData.isActive}
              onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
              className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-gray-300"
            />
            <div>
              <span className="text-xs font-bold text-slate-900">
                Enable Coupon Immediately
              </span>
              <p className="text-[10px] text-gray-500">Uncheck to save in disabled state.</p>
            </div>
          </label>

          <div className="flex items-center gap-3 shrink-0 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => navigate('/admin/coupons')}
              disabled={submitting}
              className="w-1/2 sm:w-auto px-5 py-2.5 rounded-xl border border-gray-300 text-xs font-bold text-slate-700 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="w-1/2 sm:w-auto inline-flex items-center justify-center gap-1.5 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold rounded-xl shadow-md transition-colors"
            >
              <FiSave /> {submitting ? 'Saving...' : isEditMode ? 'Update Coupon' : 'Create Coupon'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
