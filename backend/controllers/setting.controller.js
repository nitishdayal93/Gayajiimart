import StoreSettings from '../models/setting.model.js';

/**
 * @desc    Get Admin Store Settings
 * @route   GET /api/admin/settings
 * @access  Private/Admin
 */
export const getAdminSettings = async (req, res) => {
  try {
    const settings = await StoreSettings.getSingletonSettings();
    res.json({
      success: true,
      data: settings
    });
  } catch (error) {
    console.error('Error fetching admin settings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve store settings',
      error: error.message
    });
  }
};

/**
 * @desc    Update Admin Store Settings
 * @route   PATCH /api/admin/settings
 * @access  Private/Admin (SUPER_ADMIN, ADMIN, admin)
 */
export const updateAdminSettings = async (req, res) => {
  try {
    const settings = await StoreSettings.getSingletonSettings();
    const { general, contact, store, seo, socialLinks, maintenanceMode } = req.body;

    // Validation
    if (contact?.email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(contact.email)) {
        return res.status(400).json({ success: false, message: 'Please provide a valid store email address' });
      }
    }

    if (store?.minimumOrderAmount !== undefined && Number(store.minimumOrderAmount) < 0) {
      return res.status(400).json({ success: false, message: 'Minimum order amount cannot be negative' });
    }

    // Update General section
    if (general) {
      if (general.storeName !== undefined) settings.general.storeName = general.storeName;
      if (general.tagline !== undefined) settings.general.tagline = general.tagline;
      if (general.logo !== undefined) settings.general.logo = general.logo;
    }

    // Update Contact section
    if (contact) {
      if (contact.email !== undefined) settings.contact.email = contact.email;
      if (contact.phone !== undefined) settings.contact.phone = contact.phone;
      if (contact.address !== undefined) settings.contact.address = contact.address;
      if (contact.city !== undefined) settings.contact.city = contact.city;
      if (contact.state !== undefined) settings.contact.state = contact.state;
      if (contact.country !== undefined) settings.contact.country = contact.country;
      if (contact.businessHours !== undefined) settings.contact.businessHours = contact.businessHours;
    }

    // Update Store section
    if (store) {
      if (store.currency !== undefined) settings.store.currency = store.currency.toUpperCase();
      if (store.minimumOrderAmount !== undefined) settings.store.minimumOrderAmount = Number(store.minimumOrderAmount);
      if (store.storeStatus !== undefined && ['OPEN', 'CLOSED'].includes(store.storeStatus)) {
        settings.store.storeStatus = store.storeStatus;
      }
      if (store.closedMessage !== undefined) settings.store.closedMessage = store.closedMessage;
    }

    if (seo) {
      if (seo.defaultMetaTitle !== undefined) settings.seo.defaultMetaTitle = seo.defaultMetaTitle;
      if (seo.defaultMetaDescription !== undefined) settings.seo.defaultMetaDescription = seo.defaultMetaDescription;
      if (seo.defaultOgImage !== undefined) settings.seo.defaultOgImage = seo.defaultOgImage;
    }

    // Update Social Links section
    if (socialLinks) {
      if (socialLinks.facebook !== undefined) settings.socialLinks.facebook = socialLinks.facebook;
      if (socialLinks.instagram !== undefined) settings.socialLinks.instagram = socialLinks.instagram;
      if (socialLinks.twitter !== undefined) settings.socialLinks.twitter = socialLinks.twitter;
      if (socialLinks.youtube !== undefined) settings.socialLinks.youtube = socialLinks.youtube;
    }

    if (maintenanceMode !== undefined) {
      settings.maintenanceMode = Boolean(maintenanceMode);
    }

    await settings.save();

    res.json({
      success: true,
      message: 'Settings saved successfully.',
      data: settings
    });
  } catch (error) {
    console.error('Error updating admin settings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to save store settings',
      error: error.message
    });
  }
};

/**
 * @desc    Get Public Store Settings (For customer-facing storefront)
 * @route   GET /api/settings/public
 * @access  Public
 */
export const getPublicSettings = async (req, res) => {
  try {
    const settings = await StoreSettings.getSingletonSettings();

    res.json({
      success: true,
      data: {
        storeName: settings.general.storeName,
        tagline: settings.general.tagline,
        logo: settings.general.logo,
        contact: settings.contact,
        currency: settings.store.currency,
        minimumOrderAmount: settings.store.minimumOrderAmount,
        storeStatus: settings.store.storeStatus,
        closedMessage: settings.store.closedMessage,
        seo: settings.seo,
        socialLinks: settings.socialLinks,
        maintenanceMode: settings.maintenanceMode
      }
    });
  } catch (error) {
    console.error('Error fetching public settings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch public store information',
      error: error.message
    });
  }
};
