import { useState, useEffect } from 'react';
import api from '../../services/api';
import AdminPageHeader from '../../components/admin/AdminPageHeader';
import AdminLoadingState from '../../components/admin/AdminLoadingState';
import {
  FiSave,
  FiGlobe,
  FiShoppingBag,
  FiPhoneCall,
  FiSearch,
  FiCheckCircle,
  FiAlertCircle,
  FiInfo,
  FiLock,
  FiRefreshCw,
  FiLink
} from 'react-icons/fi';

const AdminSettings = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [toastMsg, setToastMsg] = useState('');
  const [activeTab, setActiveTab] = useState('general');

  // Form State
  const [formData, setFormData] = useState({
    general: {
      storeName: 'Gaya Jii Mart',
      tagline: 'Gaya Ka Apna Online Mart',
      logo: ''
    },
    contact: {
      email: '',
      phone: '',
      address: '',
      city: '',
      state: '',
      country: '',
      businessHours: ''
    },
    store: {
      currency: 'INR',
      minimumOrderAmount: 0,
      storeStatus: 'OPEN',
      closedMessage: 'Our online store is currently closed for maintenance. Please check back soon!'
    },
    seo: {
      defaultMetaTitle: 'Gaya Jii Mart | Gaya Ka Apna Online Mart',
      defaultMetaDescription: 'Buy groceries, daily essentials, fresh fruits, vegetables, and household items online at Gaya Jii Mart.',
      defaultOgImage: ''
    },
    socialLinks: {
      facebook: '',
      instagram: '',
      twitter: '',
      youtube: ''
    }
  });

  const fetchSettings = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get('/admin/settings');
      if (res.data.success && res.data.data) {
        const d = res.data.data;
        setFormData({
          general: {
            storeName: d.general?.storeName || 'Gaya Jii Mart',
            tagline: d.general?.tagline || 'Gaya Ka Apna Online Mart',
            logo: d.general?.logo || ''
          },
          contact: {
            email: d.contact?.email || '',
            phone: d.contact?.phone || '',
            address: d.contact?.address || '',
            city: d.contact?.city || '',
            state: d.contact?.state || '',
            country: d.contact?.country || '',
            businessHours: d.contact?.businessHours || ''
          },
          store: {
            currency: d.store?.currency || 'INR',
            minimumOrderAmount: d.store?.minimumOrderAmount ?? 0,
            storeStatus: d.store?.storeStatus || 'OPEN',
            closedMessage: d.store?.closedMessage || 'Our online store is currently closed for maintenance. Please check back soon!'
          },
          seo: {
            defaultMetaTitle: d.seo?.defaultMetaTitle || 'Gaya Jii Mart | Gaya Ka Apna Online Mart',
            defaultMetaDescription: d.seo?.defaultMetaDescription || 'Buy groceries, daily essentials, fresh fruits, vegetables, and household items online at Gaya Jii Mart.',
            defaultOgImage: d.seo?.defaultOgImage || ''
          },
          socialLinks: {
            facebook: d.socialLinks?.facebook || '',
            instagram: d.socialLinks?.instagram || '',
            twitter: d.socialLinks?.twitter || '',
            youtube: d.socialLinks?.youtube || ''
          }
        });
      }
    } catch (err) {
      console.error('Error fetching settings:', err);
      setError(err.response?.data?.message || 'Failed to load store settings from server');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4000);
  };

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    try {
      setSaving(true);
      setError(null);

      const res = await api.patch('/admin/settings', formData);
      if (res.data.success) {
        showToast('Settings saved successfully.');
      } else {
        setError(res.data.message || 'Failed to save settings');
      }
    } catch (err) {
      console.error('Save Settings Error:', err);
      setError(err.response?.data?.message || 'Error occurred while saving settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <AdminLoadingState message="Loading Gaya Jii Mart store settings..." />;
  }

  const tabs = [
    { id: 'general', label: 'General Info', icon: FiGlobe },
    { id: 'store', label: 'Store & Orders', icon: FiShoppingBag },
    { id: 'contact', label: 'Contact & Hours', icon: FiPhoneCall },
    { id: 'seo', label: 'SEO Metadata', icon: FiSearch },
    { id: 'social', label: 'Social Media', icon: FiLink }
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Page Header */}
      <AdminPageHeader
        title="Essential Store Settings"
        description="Configure store identity, contact info, operating hours, minimum order limits, and default SEO metadata."
        actionLabel={saving ? 'Saving...' : 'Save Changes'}
        actionIcon={FiSave}
        onAction={handleSave}
      />

      {/* Success Toast */}
      {toastMsg && (
        <div className="bg-emerald-500 text-white px-4 py-3 rounded-2xl shadow-sm flex items-center gap-3 text-sm animate-fade-in">
          <FiCheckCircle className="w-5 h-5 shrink-0" />
          <p className="font-semibold flex-1">{toastMsg}</p>
        </div>
      )}

      {/* Error Banner */}
      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-2xl text-xs font-semibold flex items-center gap-2">
          <FiAlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
          <span>{error}</span>
        </div>
      )}

      {/* Main Settings Panel */}
      <div className="bg-white border border-gray-200 shadow-2xs rounded-3xl overflow-hidden">
        {/* Tab Header Bar */}
        <div className="flex border-b border-gray-100 bg-slate-50/80 overflow-x-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 py-3.5 px-5 font-bold text-xs sm:text-sm border-b-2 whitespace-nowrap transition-colors ${
                  isActive
                    ? 'border-slate-900 text-slate-900 bg-white'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-amber-500' : 'text-slate-400'}`} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} className="p-5 sm:p-7 space-y-6">
          {/* TAB 1: GENERAL INFO */}
          {activeTab === 'general' && (
            <div className="space-y-5">
              <div className="border-b border-gray-100 pb-3">
                <h3 className="text-base font-bold text-slate-900">General Brand Profile</h3>
                <p className="text-xs text-slate-500 font-medium">Core branding details for Gaya Jii Mart</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Store Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.general.storeName}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        general: { ...formData.general, storeName: e.target.value }
                      })
                    }
                    placeholder="Gaya Jii Mart"
                    className="w-full bg-slate-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 font-semibold focus:outline-none focus:border-slate-900 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Store Tagline *</label>
                  <input
                    type="text"
                    required
                    value={formData.general.tagline}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        general: { ...formData.general, tagline: e.target.value }
                      })
                    }
                    placeholder="Gaya Ka Apna Online Mart"
                    className="w-full bg-slate-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 font-semibold focus:outline-none focus:border-slate-900 focus:bg-white"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Store Logo URL</label>
                  <input
                    type="text"
                    value={formData.general.logo}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        general: { ...formData.general, logo: e.target.value }
                      })
                    }
                    placeholder="https://example.com/logo.png"
                    className="w-full bg-slate-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 font-medium focus:outline-none focus:border-slate-900 focus:bg-white"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">Leave empty to use default header branding logo.</p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: STORE & ORDERS */}
          {activeTab === 'store' && (
            <div className="space-y-5">
              <div className="border-b border-gray-100 pb-3">
                <h3 className="text-base font-bold text-slate-900">Store Operations & Minimum Order Rules</h3>
                <p className="text-xs text-slate-500 font-medium">Configure store open/closed status and order thresholds</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Store Status *</label>
                  <select
                    value={formData.store.storeStatus}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        store: { ...formData.store, storeStatus: e.target.value }
                      })
                    }
                    className="w-full bg-slate-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-bold text-slate-900 focus:outline-none focus:border-slate-900 focus:bg-white"
                  >
                    <option value="OPEN">🟢 OPEN (Accepting Orders)</option>
                    <option value="CLOSED">🔴 CLOSED (Orders Suspended)</option>
                  </select>
                  <p className="text-[11px] text-slate-400 mt-1">When CLOSED, customers can browse items but cannot place new orders.</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Currency</label>
                  <input
                    type="text"
                    disabled
                    value={formData.store.currency}
                    className="w-full bg-slate-100 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-600 font-bold cursor-not-allowed"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">Indian Rupee (INR ₹) configured as store currency.</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Minimum Order Amount (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.store.minimumOrderAmount}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        store: { ...formData.store, minimumOrderAmount: Number(e.target.value) }
                      })
                    }
                    placeholder="0"
                    className="w-full bg-slate-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 font-bold focus:outline-none focus:border-slate-900 focus:bg-white"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">Set to 0 for no minimum order restriction.</p>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Store Closed Announcement Message</label>
                  <textarea
                    rows={2}
                    value={formData.store.closedMessage}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        store: { ...formData.store, closedMessage: e.target.value }
                      })
                    }
                    placeholder="Our online store is currently closed for maintenance. Please check back soon!"
                    className="w-full bg-slate-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 font-medium focus:outline-none focus:border-slate-900 focus:bg-white"
                  />
                </div>
              </div>

              {/* Tax / GST Information Box */}
              <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 text-amber-900 text-xs space-y-1">
                <div className="flex items-center gap-2 font-bold text-amber-900">
                  <FiInfo className="w-4 h-4 text-amber-600 shrink-0" /> Tax / GST Configuration Status
                </div>
                <p className="text-amber-800 font-medium">
                  Not configured because tax calculation is not currently implemented. Product prices are currently tax-inclusive.
                </p>
              </div>
            </div>
          )}

          {/* TAB 3: CONTACT & HOURS */}
          {activeTab === 'contact' && (
            <div className="space-y-5">
              <div className="border-b border-gray-100 pb-3">
                <h3 className="text-base font-bold text-slate-900">Store Contact Information & Hours</h3>
                <p className="text-xs text-slate-500 font-medium">Contact details displayed on customer footer, contact, and about pages</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Store Support Email</label>
                  <input
                    type="email"
                    value={formData.contact.email}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        contact: { ...formData.contact, email: e.target.value }
                      })
                    }
                    placeholder="e.g. contact@gayajiimart.com"
                    className="w-full bg-slate-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 font-semibold focus:outline-none focus:border-slate-900 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Store Contact Phone</label>
                  <input
                    type="text"
                    value={formData.contact.phone}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        contact: { ...formData.contact, phone: e.target.value }
                      })
                    }
                    placeholder="e.g. +91 9876543210"
                    className="w-full bg-slate-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 font-semibold focus:outline-none focus:border-slate-900 focus:bg-white"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Physical Address</label>
                  <input
                    type="text"
                    value={formData.contact.address}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        contact: { ...formData.contact, address: e.target.value }
                      })
                    }
                    placeholder="Gaya Main Market, Near Tower Chowk"
                    className="w-full bg-slate-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 font-medium focus:outline-none focus:border-slate-900 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    value={formData.contact.city}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        contact: { ...formData.contact, city: e.target.value }
                      })
                    }
                    placeholder="Gaya"
                    className="w-full bg-slate-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 font-medium focus:outline-none focus:border-slate-900 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">State & Country</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={formData.contact.state}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          contact: { ...formData.contact, state: e.target.value }
                        })
                      }
                      placeholder="Bihar"
                      className="w-1/2 bg-slate-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 font-medium focus:outline-none focus:border-slate-900 focus:bg-white"
                    />
                    <input
                      type="text"
                      value={formData.contact.country}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          contact: { ...formData.contact, country: e.target.value }
                        })
                      }
                      placeholder="India"
                      className="w-1/2 bg-slate-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 font-medium focus:outline-none focus:border-slate-900 focus:bg-white"
                    />
                  </div>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Store Business Hours</label>
                  <input
                    type="text"
                    value={formData.contact.businessHours}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        contact: { ...formData.contact, businessHours: e.target.value }
                      })
                    }
                    placeholder="Mon - Sat: 9:00 AM - 9:00 PM, Sun: 10:00 AM - 6:00 PM"
                    className="w-full bg-slate-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 font-medium focus:outline-none focus:border-slate-900 focus:bg-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: SEO METADATA */}
          {activeTab === 'seo' && (
            <div className="space-y-5">
              <div className="border-b border-gray-100 pb-3">
                <h3 className="text-base font-bold text-slate-900">Default Search Engine Optimization (SEO)</h3>
                <p className="text-xs text-slate-500 font-medium">Default metadata used when individual page meta tags are absent</p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Default Meta Title</label>
                  <input
                    type="text"
                    value={formData.seo.defaultMetaTitle}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        seo: { ...formData.seo, defaultMetaTitle: e.target.value }
                      })
                    }
                    placeholder="Gaya Jii Mart | Gaya Ka Apna Online Mart"
                    className="w-full bg-slate-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 font-semibold focus:outline-none focus:border-slate-900 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Default Meta Description</label>
                  <textarea
                    rows={3}
                    value={formData.seo.defaultMetaDescription}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        seo: { ...formData.seo, defaultMetaDescription: e.target.value }
                      })
                    }
                    placeholder="Buy groceries, daily essentials, fresh fruits, vegetables, and household items online at Gaya Jii Mart."
                    className="w-full bg-slate-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 font-medium focus:outline-none focus:border-slate-900 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Default OpenGraph Image URL</label>
                  <input
                    type="text"
                    value={formData.seo.defaultOgImage}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        seo: { ...formData.seo, defaultOgImage: e.target.value }
                      })
                    }
                    placeholder="https://example.com/og-banner.jpg"
                    className="w-full bg-slate-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 font-medium focus:outline-none focus:border-slate-900 focus:bg-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: SOCIAL MEDIA LINKS */}
          {activeTab === 'social' && (
            <div className="space-y-5">
              <div className="border-b border-gray-100 pb-3">
                <h3 className="text-base font-bold text-slate-900">Social Media Links</h3>
                <p className="text-xs text-slate-500 font-medium">Add links to your social media profiles. Leave blank to hide the icon from the footer.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Facebook URL</label>
                  <input
                    type="url"
                    value={formData.socialLinks.facebook}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        socialLinks: { ...formData.socialLinks, facebook: e.target.value }
                      })
                    }
                    placeholder="https://facebook.com/gayajiimart"
                    className="w-full bg-slate-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 font-medium focus:outline-none focus:border-slate-900 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Instagram URL</label>
                  <input
                    type="url"
                    value={formData.socialLinks.instagram}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        socialLinks: { ...formData.socialLinks, instagram: e.target.value }
                      })
                    }
                    placeholder="https://instagram.com/gayajiimart"
                    className="w-full bg-slate-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 font-medium focus:outline-none focus:border-slate-900 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Twitter URL</label>
                  <input
                    type="url"
                    value={formData.socialLinks.twitter}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        socialLinks: { ...formData.socialLinks, twitter: e.target.value }
                      })
                    }
                    placeholder="https://twitter.com/gayajiimart"
                    className="w-full bg-slate-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 font-medium focus:outline-none focus:border-slate-900 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">YouTube URL</label>
                  <input
                    type="url"
                    value={formData.socialLinks.youtube}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        socialLinks: { ...formData.socialLinks, youtube: e.target.value }
                      })
                    }
                    placeholder="https://youtube.com/@gayajiimart"
                    className="w-full bg-slate-50 border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 font-medium focus:outline-none focus:border-slate-900 focus:bg-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Action Bar */}
          <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
            <button
              type="button"
              onClick={fetchSettings}
              className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors flex items-center gap-1.5"
            >
              <FiRefreshCw className="w-3.5 h-3.5" /> Reset Form
            </button>

            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm rounded-xl transition-colors shadow-xs flex items-center gap-2"
            >
              <FiSave className="w-4 h-4 text-amber-400" />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AdminSettings;
