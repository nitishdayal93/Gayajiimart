import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import AdminLoadingState from '../../components/admin/AdminLoadingState';
import {
  FiArrowLeft,
  FiSave,
  FiTruck,
  FiMapPin,
  FiDollarSign,
  FiClock,
  FiCheckCircle,
  FiAlertCircle,
  FiLayers
} from 'react-icons/fi';

export default function DeliveryAreaForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditMode = Boolean(id);

  const [loading, setLoading] = useState(isEditMode);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Form State
  const [formData, setFormData] = useState({
    pincode: '',
    areaName: '',
    city: 'Gaya',
    district: 'Gaya',
    state: 'Bihar',
    country: 'India',
    isServiceable: true,
    deliveryCharge: 30,
    freeDeliveryAbove: 499,
    minimumOrderValue: 0,
    estimatedDeliveryMinDays: 1,
    estimatedDeliveryMaxDays: 2
  });

  useEffect(() => {
    if (isEditMode) {
      fetchDeliveryArea();
    }
  }, [id]);

  const fetchDeliveryArea = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get(`/admin/delivery/${id}`);
      if (res.data.success && res.data.area) {
        const area = res.data.area;
        setFormData({
          pincode: area.pincode || '',
          areaName: area.areaName || area.area || '',
          city: area.city || 'Gaya',
          district: area.district || 'Gaya',
          state: area.state || 'Bihar',
          country: area.country || 'India',
          isServiceable: area.isServiceable !== undefined ? area.isServiceable : area.isActive !== undefined ? area.isActive : true,
          deliveryCharge: area.deliveryCharge ?? 30,
          freeDeliveryAbove: area.freeDeliveryAbove ?? area.minFreeDeliveryAmount ?? 499,
          minimumOrderValue: area.minimumOrderValue ?? 0,
          estimatedDeliveryMinDays: area.estimatedDeliveryMinDays ?? 1,
          estimatedDeliveryMaxDays: area.estimatedDeliveryMaxDays ?? 2
        });
      }
    } catch (err) {
      console.error('Error fetching delivery area:', err);
      setError(err.response?.data?.message || 'Failed to load delivery area details');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    // Frontend Validations
    const cleanPin = String(formData.pincode).trim();
    if (!cleanPin || !/^\d{6}$/.test(cleanPin)) {
      setError('Please provide a valid 6-digit numeric PIN code (e.g. 823001).');
      return;
    }

    if (!String(formData.areaName).trim()) {
      setError('Area / Locality name is required.');
      return;
    }

    if (!String(formData.city).trim()) {
      setError('City is required.');
      return;
    }

    if (!String(formData.state).trim()) {
      setError('State is required.');
      return;
    }

    const charge = Number(formData.deliveryCharge);
    const freeAbove = Number(formData.freeDeliveryAbove);
    const minOrder = Number(formData.minimumOrderValue);
    const minDays = Number(formData.estimatedDeliveryMinDays);
    const maxDays = Number(formData.estimatedDeliveryMaxDays);

    if (isNaN(charge) || charge < 0) {
      setError('Delivery charge must be a valid non-negative number.');
      return;
    }

    if (isNaN(freeAbove) || freeAbove < 0) {
      setError('Free delivery threshold must be a valid non-negative number.');
      return;
    }

    if (isNaN(minOrder) || minOrder < 0) {
      setError('Minimum order value must be a valid non-negative number.');
      return;
    }

    if (isNaN(minDays) || minDays < 0) {
      setError('Minimum ETA days must be a non-negative integer.');
      return;
    }

    if (isNaN(maxDays) || maxDays < minDays) {
      setError('Maximum ETA days cannot be less than minimum ETA days.');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        pincode: cleanPin,
        areaName: String(formData.areaName).trim(),
        city: String(formData.city).trim(),
        district: String(formData.district).trim(),
        state: String(formData.state).trim(),
        country: String(formData.country).trim(),
        isServiceable: Boolean(formData.isServiceable),
        deliveryCharge: charge,
        freeDeliveryAbove: freeAbove,
        minimumOrderValue: minOrder,
        estimatedDeliveryMinDays: minDays,
        estimatedDeliveryMaxDays: maxDays
      };

      if (isEditMode) {
        const res = await api.put(`/admin/delivery/${id}`, payload);
        if (res.data.success) {
          setSuccessMsg('Delivery area updated successfully!');
          setTimeout(() => navigate('/admin/delivery'), 1200);
        }
      } else {
        const res = await api.post('/admin/delivery', payload);
        if (res.data.success) {
          setSuccessMsg('Delivery area created successfully!');
          setTimeout(() => navigate('/admin/delivery'), 1200);
        }
      }
    } catch (err) {
      console.error('Error saving delivery area:', err);
      setError(err.response?.data?.message || 'Failed to save delivery area. Please check inputs.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <AdminLoadingState message="Loading delivery area configuration..." />;
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <AdminPageHeader
        title={isEditMode ? `Edit Delivery Area (${formData.pincode})` : 'Create New Delivery Area'}
        description="Configure serviceable PIN codes, delivery charges, thresholds, and estimated delivery times for Gaya Jii Mart."
        actionLabel="Back to Delivery Areas"
        actionIcon={FiArrowLeft}
        onAction={() => navigate('/admin/delivery')}
      />

      {/* Alert Banners */}
      {error && (
        <div className="bg-rose-500/10 border border-rose-500/30 text-rose-400 p-4 rounded-xl flex items-center gap-3 text-sm">
          <FiAlertCircle className="w-5 h-5 shrink-0 text-rose-400" />
          <p className="flex-1">{error}</p>
        </div>
      )}

      {successMsg && (
        <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 p-4 rounded-xl flex items-center gap-3 text-sm">
          <FiCheckCircle className="w-5 h-5 shrink-0 text-emerald-400" />
          <p className="flex-1">{successMsg}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Location & PIN Code */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-800">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center font-bold">
              <FiMapPin className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">1. Location & PIN Code Details</h2>
              <p className="text-xs text-slate-400">Specify Indian 6-digit postal code and geographic area hierarchy.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {/* PIN Code */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                PIN Code <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                name="pincode"
                value={formData.pincode}
                onChange={handleChange}
                maxLength={6}
                placeholder="e.g. 823001"
                required
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500 transition-colors tracking-widest font-mono"
              />
              <p className="text-[11px] text-slate-400 mt-1">Must be exactly 6 numeric digits.</p>
            </div>

            {/* Area / Locality */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Area / Locality Name <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                name="areaName"
                value={formData.areaName}
                onChange={handleChange}
                placeholder="e.g. Gaya Town / Manpur / Bodh Gaya"
                required
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500 transition-colors"
              />
            </div>

            {/* City */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                City <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                name="city"
                value={formData.city}
                onChange={handleChange}
                placeholder="e.g. Gaya"
                required
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500 transition-colors"
              />
            </div>

            {/* District */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">District</label>
              <input
                type="text"
                name="district"
                value={formData.district}
                onChange={handleChange}
                placeholder="e.g. Gaya"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500 transition-colors"
              />
            </div>

            {/* State */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                State <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                name="state"
                value={formData.state}
                onChange={handleChange}
                placeholder="e.g. Bihar"
                required
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500 transition-colors"
              />
            </div>

            {/* Country */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Country</label>
              <input
                type="text"
                name="country"
                value={formData.country}
                onChange={handleChange}
                placeholder="India"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500 transition-colors"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Serviceability & Order Rules */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-800">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-bold">
              <FiDollarSign className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">2. Serviceability Status & Pricing Rules</h2>
              <p className="text-xs text-slate-400">Set delivery charges, free delivery threshold, and minimum order requirements.</p>
            </div>
          </div>

          {/* Serviceable Toggle */}
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between">
            <div>
              <span className="text-sm font-bold text-white block">Serviceable Status</span>
              <span className="text-xs text-slate-400 block mt-0.5">
                When active, customers in this PIN code can place orders for home delivery.
              </span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                name="isServiceable"
                checked={formData.isServiceable}
                onChange={handleChange}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Standard Delivery Charge */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Standard Delivery Charge (₹) <span className="text-rose-400">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-2.5 text-slate-400 font-bold text-sm">₹</span>
                <input
                  type="number"
                  name="deliveryCharge"
                  value={formData.deliveryCharge}
                  onChange={handleChange}
                  min={0}
                  step={1}
                  placeholder="30"
                  required
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-8 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500 transition-colors"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Fee charged if order is below free threshold.</p>
            </div>

            {/* Free Delivery Above Threshold */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Free Delivery Above (₹) <span className="text-rose-400">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-2.5 text-slate-400 font-bold text-sm">₹</span>
                <input
                  type="number"
                  name="freeDeliveryAbove"
                  value={formData.freeDeliveryAbove}
                  onChange={handleChange}
                  min={0}
                  step={1}
                  placeholder="499"
                  required
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-8 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500 transition-colors"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Orders reaching this amount get ₹0 delivery fee.</p>
            </div>

            {/* Minimum Order Value */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Minimum Order Value (₹)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-2.5 text-slate-400 font-bold text-sm">₹</span>
                <input
                  type="number"
                  name="minimumOrderValue"
                  value={formData.minimumOrderValue}
                  onChange={handleChange}
                  min={0}
                  step={1}
                  placeholder="0"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-8 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500 transition-colors"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Minimum total required to allow checkout (0 = no min limit).</p>
            </div>
          </div>
        </div>

        {/* Section 3: Estimated Delivery Time (ETA) */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-800">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center font-bold">
              <FiClock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">3. Estimated Delivery Time (ETA)</h2>
              <p className="text-xs text-slate-400">Configure expected delivery duration window in days.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Min Days */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Minimum Delivery Days <span className="text-rose-400">*</span>
              </label>
              <input
                type="number"
                name="estimatedDeliveryMinDays"
                value={formData.estimatedDeliveryMinDays}
                onChange={handleChange}
                min={0}
                placeholder="1"
                required
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500 transition-colors"
              />
              <p className="text-[11px] text-slate-400 mt-1">e.g. 1 (Same day / 1 day minimum)</p>
            </div>

            {/* Max Days */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Maximum Delivery Days <span className="text-rose-400">*</span>
              </label>
              <input
                type="number"
                name="estimatedDeliveryMaxDays"
                value={formData.estimatedDeliveryMaxDays}
                onChange={handleChange}
                min={0}
                placeholder="2"
                required
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500 transition-colors"
              />
              <p className="text-[11px] text-slate-400 mt-1">e.g. 2 (Estimated 1-2 days window)</p>
            </div>
          </div>
        </div>

        {/* Submit Actions */}
        <div className="flex items-center justify-end gap-4 pt-4 border-t border-slate-800">
          <button
            type="button"
            onClick={() => navigate('/admin/delivery')}
            className="px-5 py-2.5 rounded-xl border border-slate-700 text-slate-300 text-xs font-bold hover:bg-slate-800 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center gap-2 shadow-sm disabled:opacity-50 transition-colors"
          >
            <FiSave className="w-4 h-4" />
            <span>{submitting ? 'Saving Configuration...' : isEditMode ? 'Update Delivery Area' : 'Create Delivery Area'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
