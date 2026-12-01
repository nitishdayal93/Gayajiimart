import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import AdminLoadingState from '../../components/admin/AdminLoadingState';
import {
  FiArrowLeft,
  FiSave,
  FiImage,
  FiUpload,
  FiLink,
  FiCalendar,
  FiAlertCircle,
  FiAward,
  FiShoppingBag,
  FiArrowRight,
  FiMonitor,
  FiSmartphone
} from 'react-icons/fi';

export default function BannerForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditMode = Boolean(id);

  const [loading, setLoading] = useState(isEditMode);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingDesktop, setUploadingDesktop] = useState(false);
  const [uploadingMobile, setUploadingMobile] = useState(false);
  const [error, setError] = useState('');

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    subtitle: '',
    description: '',
    desktopImage: '',
    mobileImage: '',
    imageAlt: '',
    ctaText: 'Shop Now',
    ctaLink: '/shop',
    secondaryCtaText: '',
    secondaryCtaLink: '',
    displayOrder: 1,
    placement: 'HOME_HERO',
    startDate: '',
    endDate: '',
    isActive: true,
    openInNewTab: false
  });

  const [previewMode, setPreviewMode] = useState('desktop');

  useEffect(() => {
    if (isEditMode) {
      fetchBannerDetails();
    }
  }, [id]);

  const fetchBannerDetails = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get(`/admin/banners/${id}`);
      if (res.data.success) {
        const b = res.data.banner;
        setFormData({
          title: b.title || '',
          subtitle: b.subtitle || '',
          description: b.description || '',
          desktopImage: b.desktopImage || b.image || '',
          mobileImage: b.mobileImage || '',
          imageAlt: b.imageAlt || '',
          ctaText: b.ctaText || 'Shop Now',
          ctaLink: b.ctaLink || b.targetUrl || '/shop',
          secondaryCtaText: b.secondaryCtaText || '',
          secondaryCtaLink: b.secondaryCtaLink || '',
          displayOrder: b.displayOrder !== undefined ? b.displayOrder : (b.order || 1),
          placement: b.placement || 'HOME_HERO',
          startDate: b.startDate ? new Date(b.startDate).toISOString().slice(0, 16) : '',
          endDate: b.endDate ? new Date(b.endDate).toISOString().slice(0, 16) : '',
          isActive: b.isActive !== undefined ? b.isActive : true,
          openInNewTab: Boolean(b.openInNewTab)
        });
      }
    } catch (err) {
      console.error('Error fetching banner detail:', err);
      setError(err.response?.data?.message || 'Banner not found');
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e, type) => {
    const file = e.target.files[0];
    if (!file) return;

    const data = new FormData();
    data.append('image', file);

    try {
      if (type === 'desktop') setUploadingDesktop(true);
      else setUploadingMobile(true);

      const res = await api.post('/admin/upload', data, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (res.data.success && res.data.data?.url) {
        const url = res.data.data.url;
        if (type === 'desktop') {
          setFormData((prev) => ({ ...prev, desktopImage: url }));
        } else {
          setFormData((prev) => ({ ...prev, mobileImage: url }));
        }
      }
    } catch (err) {
      console.error('Upload Error:', err);
      alert(err.response?.data?.message || 'Image upload failed');
    } finally {
      if (type === 'desktop') setUploadingDesktop(false);
      else setUploadingMobile(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.title.trim()) {
      setError('Banner title is required');
      return;
    }

    if (!formData.desktopImage.trim()) {
      setError('Desktop banner image URL is required');
      return;
    }

    if (formData.startDate && formData.endDate && new Date(formData.endDate) <= new Date(formData.startDate)) {
      setError('Expiry date must be after start date');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        ...formData,
        displayOrder: Number(formData.displayOrder),
        startDate: formData.startDate ? formData.startDate : null,
        endDate: formData.endDate ? formData.endDate : null
      };

      if (isEditMode) {
        await api.put(`/admin/banners/${id}`, payload);
      } else {
        await api.post('/admin/banners', payload);
      }

      navigate('/admin/banners');
    } catch (err) {
      console.error('Save Banner Error:', err);
      setError(err.response?.data?.message || 'Error saving banner');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <AdminLoadingState message="Loading banner details..." />;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Back Button & Header */}
      <div className="space-y-2">
        <button
          onClick={() => navigate('/admin/banners')}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 transition-colors"
        >
          <FiArrowLeft /> Back to Banners
        </button>

        <AdminPageHeader
          title={isEditMode ? `Edit Banner '${formData.title}'` : 'Create New Banner'}
          description={isEditMode ? 'Modify promotional banner settings and images.' : 'Add a new promotional banner slide for customer homepage.'}
        />
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2">
          <FiAlertCircle className="text-base shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Real-time Preview Banner Header Card */}
      <div className="bg-white p-5 rounded-3xl border border-gray-200 shadow-2xs space-y-3">
        <div className="flex items-center justify-between border-b border-gray-100 pb-2">
          <h2 className="text-xs font-extrabold text-slate-900 uppercase tracking-wide flex items-center gap-2">
            <FiImage className="text-emerald-600" /> Real-Time Customer Banner Preview
          </h2>

          <div className="bg-slate-100 p-1 rounded-xl flex items-center gap-1 text-xs">
            <button
              type="button"
              onClick={() => setPreviewMode('desktop')}
              className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg font-bold text-[11px] transition-all ${
                previewMode === 'desktop' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
              }`}
            >
              <FiMonitor /> Desktop
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode('mobile')}
              className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg font-bold text-[11px] transition-all ${
                previewMode === 'mobile' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
              }`}
            >
              <FiSmartphone /> Mobile
            </button>
          </div>
        </div>

        <div className="flex justify-center bg-slate-900/5 p-4 rounded-2xl overflow-hidden">
          <div className={`transition-all duration-300 ${previewMode === 'mobile' ? 'max-w-xs w-full' : 'w-full max-w-2xl'}`}>
            <div className="relative rounded-3xl overflow-hidden shadow-md border border-gray-200 bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-900 text-white min-h-[220px] flex items-center">
              <div className="absolute inset-0">
                {formData.desktopImage ? (
                  <img
                    src={previewMode === 'mobile' && formData.mobileImage ? formData.mobileImage : formData.desktopImage}
                    alt={formData.imageAlt || formData.title}
                    className="w-full h-full object-cover opacity-30"
                  />
                ) : (
                  <div className="w-full h-full bg-slate-800 flex items-center justify-center text-xs text-slate-500 font-bold">
                    [No Image Selected]
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-r from-emerald-950/95 via-emerald-900/85 to-transparent"></div>
              </div>

              <div className="relative z-10 p-5 sm:p-8 space-y-2">
                <span className="inline-flex items-center gap-1 bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase">
                  <FiAward className="text-amber-400" /> Gaya Jii Mart Express
                </span>

                <h3 className="text-lg sm:text-2xl font-black tracking-tight leading-tight">
                  {formData.title || 'Your Banner Title'}
                </h3>

                {formData.subtitle && (
                  <p className="text-xs text-emerald-100 font-normal line-clamp-2">
                    {formData.subtitle}
                  </p>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  <span className="px-3 py-1.5 bg-amber-500 text-gray-950 font-bold rounded-xl shadow-xs inline-flex items-center gap-1 text-xs">
                    <FiShoppingBag />
                    <span>{formData.ctaText || 'Shop Now'}</span>
                    <FiArrowRight />
                  </span>

                  {formData.secondaryCtaText && (
                    <span className="px-3 py-1.5 bg-white/10 text-white font-bold rounded-xl border border-white/20 text-xs">
                      {formData.secondaryCtaText}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* SECTION 1: BASIC INFORMATION */}
        <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
            <FiImage className="text-emerald-600 text-lg" />
            <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wide">
              Basic Information
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Banner Title <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Fresh Fruits & Vegetables Sale"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full p-2.5 text-xs font-bold border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Placement Location
              </label>
              <select
                value={formData.placement}
                onChange={(e) => setFormData({ ...formData, placement: e.target.value })}
                className="w-full p-2.5 text-xs font-bold border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none bg-white"
              >
                <option value="HOME_HERO">Home Hero Banner (Main Slider)</option>
                <option value="HOME_PROMOTION">Home Promotional Card</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Subtitle Tagline
              </label>
              <input
                type="text"
                placeholder="e.g. Get up to 40% OFF on farm-fresh produce delivered in 2 hours"
                value={formData.subtitle}
                onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
                className="w-full p-2.5 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>
          </div>
        </div>

        {/* SECTION 2: IMAGES & ALT TEXT */}
        <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
            <FiUpload className="text-emerald-600 text-lg" />
            <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wide">
              Images & Alt Text
            </h2>
          </div>

          <div className="space-y-4">
            {/* Desktop Image Input */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Desktop Image URL <span className="text-rose-500">*</span>
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="url"
                  required
                  placeholder="https://images.unsplash.com/... or upload image"
                  value={formData.desktopImage}
                  onChange={(e) => setFormData({ ...formData, desktopImage: e.target.value })}
                  className="w-full p-2.5 text-xs font-mono border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                />
                <label className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl cursor-pointer shrink-0 transition-colors inline-flex items-center gap-1.5">
                  <FiUpload /> {uploadingDesktop ? 'Uploading...' : 'Upload'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileUpload(e, 'desktop')}
                    className="hidden"
                    disabled={uploadingDesktop}
                  />
                </label>
              </div>
            </div>

            {/* Mobile Image Input */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Mobile Image URL (Optional - Falls back to Desktop Image)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="url"
                  placeholder="https://images.unsplash.com/... (compact mobile ratio)"
                  value={formData.mobileImage}
                  onChange={(e) => setFormData({ ...formData, mobileImage: e.target.value })}
                  className="w-full p-2.5 text-xs font-mono border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                />
                <label className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer shrink-0 transition-colors inline-flex items-center gap-1.5">
                  <FiUpload /> {uploadingMobile ? 'Uploading...' : 'Upload Mobile'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileUpload(e, 'mobile')}
                    className="hidden"
                    disabled={uploadingMobile}
                  />
                </label>
              </div>
            </div>

            {/* Image Alt Text */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Descriptive Image Alt Text
              </label>
              <input
                type="text"
                placeholder="e.g. Fresh fruits and vegetable discount banner for Gaya Jii Mart"
                value={formData.imageAlt}
                onChange={(e) => setFormData({ ...formData, imageAlt: e.target.value })}
                className="w-full p-2.5 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>
          </div>
        </div>

        {/* SECTION 3: CALL TO ACTION (CTA) */}
        <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
            <FiLink className="text-emerald-600 text-lg" />
            <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wide">
              Call to Action (CTA) Links
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Primary CTA Button Label
              </label>
              <input
                type="text"
                placeholder="Shop Now"
                value={formData.ctaText}
                onChange={(e) => setFormData({ ...formData, ctaText: e.target.value })}
                className="w-full p-2.5 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Primary CTA Link Route
              </label>
              <input
                type="text"
                placeholder="/shop or /categories/fresh-vegetables"
                value={formData.ctaLink}
                onChange={(e) => setFormData({ ...formData, ctaLink: e.target.value })}
                className="w-full p-2.5 text-xs font-mono border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Secondary CTA Button Label (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Ramna Tilkut Specials"
                value={formData.secondaryCtaText}
                onChange={(e) => setFormData({ ...formData, secondaryCtaText: e.target.value })}
                className="w-full p-2.5 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Secondary CTA Link Route (Optional)
              </label>
              <input
                type="text"
                placeholder="/categories"
                value={formData.secondaryCtaLink}
                onChange={(e) => setFormData({ ...formData, secondaryCtaLink: e.target.value })}
                className="w-full p-2.5 text-xs font-mono border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>
          </div>
        </div>

        {/* SECTION 4: DISPLAY ORDER & SCHEDULE */}
        <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
            <FiCalendar className="text-emerald-600 text-lg" />
            <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wide">
              Display Order & Validity Schedule
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Display Order Number
              </label>
              <input
                type="number"
                min="0"
                placeholder="1 (Lower numbers show first)"
                value={formData.displayOrder}
                onChange={(e) => setFormData({ ...formData, displayOrder: e.target.value })}
                className="w-full p-2.5 text-xs font-bold border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
              />
              <p className="text-[10px] text-gray-400 mt-1">1 = First slide, 2 = Second slide...</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Start Date & Time (Optional)
              </label>
              <input
                type="datetime-local"
                value={formData.startDate}
                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                className="w-full p-2.5 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
              />
              <p className="text-[10px] text-gray-400 mt-1">Leave empty to activate immediately.</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Expiry Date & Time (Optional)
              </label>
              <input
                type="datetime-local"
                value={formData.endDate}
                onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                className="w-full p-2.5 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
              />
              <p className="text-[10px] text-gray-400 mt-1">Leave empty for no expiry date.</p>
            </div>
          </div>

          <div className="pt-2">
            <label className="relative flex items-center gap-3 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={formData.openInNewTab}
                onChange={(e) => setFormData({ ...formData, openInNewTab: e.target.checked })}
                className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-gray-300"
              />
              <span className="text-xs font-bold text-slate-800">
                Open CTA links in new tab (_blank)
              </span>
            </label>
          </div>
        </div>

        {/* SECTION 5: ACCOUNT STATUS & SAVE ACTIONS */}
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
                Enable Banner Immediately
              </span>
              <p className="text-[10px] text-gray-500 font-medium">Uncheck to save banner in disabled state.</p>
            </div>
          </label>

          <div className="flex items-center gap-3 shrink-0 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => navigate('/admin/banners')}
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
              <FiSave /> {submitting ? 'Saving...' : isEditMode ? 'Update Banner' : 'Create Banner'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
