import mongoose from 'mongoose';

const bannerSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Banner title is required'],
      trim: true
    },
    subtitle: {
      type: String,
      default: '',
      trim: true
    },
    description: {
      type: String,
      default: '',
      trim: true
    },
    badge: {
      type: String,
      default: '',
      trim: true
    },
    image: {
      type: String,
      default: '' // Backward compatibility alias for desktopImage
    },
    desktopImage: {
      type: String,
      required: [true, 'Desktop image URL is required'],
      trim: true
    },
    mobileImage: {
      type: String,
      default: '',
      trim: true
    },
    imageAlt: {
      type: String,
      default: '',
      trim: true
    },
    ctaText: {
      type: String,
      default: 'Shop Now',
      trim: true
    },
    ctaLink: {
      type: String,
      default: '/shop',
      trim: true
    },
    destinationType: {
      type: String,
      enum: ['Product', 'Category', 'Shop', 'Custom URL'],
      default: 'Shop'
    },
    destinationValue: {
      type: String,
      default: '/shop',
      trim: true
    },
    targetUrl: {
      type: String,
      default: '/shop' // Backward compatibility alias for ctaLink
    },
    secondaryCtaText: {
      type: String,
      default: '',
      trim: true
    },
    secondaryCtaLink: {
      type: String,
      default: '',
      trim: true
    },
    displayOrder: {
      type: Number,
      default: 0,
      index: true
    },
    order: {
      type: Number,
      default: 0 // Backward compatibility alias for displayOrder
    },
    placement: {
      type: String,
      enum: ['HOME_HERO', 'HOME_PROMOTION'],
      default: 'HOME_HERO',
      index: true
    },
    startDate: {
      type: Date,
      default: null
    },
    endDate: {
      type: Date,
      default: null
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true
    },
    openInNewTab: {
      type: Boolean,
      default: false
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  {
    timestamps: true
  }
);

// Pre-save hook to keep aliases synchronized
bannerSchema.pre('save', function (next) {
  if (this.desktopImage && !this.image) {
    this.image = this.desktopImage;
  } else if (this.image && !this.desktopImage) {
    this.desktopImage = this.image;
  }

  if (this.ctaLink && !this.targetUrl) {
    this.targetUrl = this.ctaLink;
  } else if (this.targetUrl && !this.ctaLink) {
    this.ctaLink = this.targetUrl;
  }

  if (this.displayOrder !== undefined) {
    this.order = this.displayOrder;
  } else if (this.order !== undefined) {
    this.displayOrder = this.order;
  }

  next();
});

// Helper to derive status
bannerSchema.methods.getStatus = function () {
  const now = new Date();
  if (!this.isActive) return 'disabled';
  if (this.startDate && now < new Date(this.startDate)) return 'scheduled';
  if (this.endDate && now > new Date(this.endDate)) return 'expired';
  return 'active';
};

const Banner = mongoose.model('Banner', bannerSchema);

export default Banner;
