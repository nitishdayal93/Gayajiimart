import mongoose from 'mongoose';

const storeSettingsSchema = new mongoose.Schema(
  {
    general: {
      storeName: { type: String, default: 'Gaya Jii Mart', trim: true },
      tagline: { type: String, default: 'Gaya Ka Apna Online Mart', trim: true },
      logo: { type: String, default: '', trim: true }
    },
    contact: {
      email: { type: String, default: '', trim: true, lowercase: true },
      phone: { type: String, default: '', trim: true },
      address: { type: String, default: '', trim: true },
      city: { type: String, default: '', trim: true },
      state: { type: String, default: '', trim: true },
      country: { type: String, default: '', trim: true },
      businessHours: { type: String, default: '', trim: true }
    },
    store: {
      currency: { type: String, default: 'INR', uppercase: true, trim: true },
      minimumOrderAmount: { type: Number, default: 0, min: [0, 'Minimum order amount cannot be negative'] },
      storeStatus: { type: String, enum: ['OPEN', 'CLOSED'], default: 'OPEN' },
      closedMessage: { type: String, default: 'Our online store is currently closed for maintenance. Please check back soon!', trim: true }
    },
    seo: {
      defaultMetaTitle: { type: String, default: 'Gaya Jii Mart | Gaya Ka Apna Online Mart', trim: true },
      defaultMetaDescription: { type: String, default: 'Buy groceries, daily essentials, fresh fruits, vegetables, and household items online at Gaya Jii Mart.', trim: true },
      defaultOgImage: { type: String, default: '', trim: true }
    },
    socialLinks: {
      facebook: { type: String, default: '', trim: true },
      instagram: { type: String, default: '', trim: true },
      twitter: { type: String, default: '', trim: true },
      youtube: { type: String, default: '', trim: true }
    },
    maintenanceMode: { type: Boolean, default: false }
  },
  {
    timestamps: true
  }
);

/**
 * Singleton Helper: Ensures exactly one StoreSettings document exists
 */
storeSettingsSchema.statics.getSingletonSettings = async function () {
  let settings = await this.findOne();
  if (!settings) {
    settings = await this.create({});
  }
  return settings;
};

const StoreSettings = mongoose.model('StoreSettings', storeSettingsSchema);

export default StoreSettings;
