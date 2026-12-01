import mongoose from 'mongoose';

const deliveryAreaSchema = new mongoose.Schema(
  {
    pincode: {
      type: String,
      required: [true, 'PIN code is required'],
      unique: true,
      trim: true,
      index: true,
      match: [/^\d{6}$/, 'PIN code must be exactly 6 numeric digits']
    },
    areaName: {
      type: String,
      required: [true, 'Area or locality name is required'],
      trim: true
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      default: 'Gaya',
      trim: true
    },
    district: {
      type: String,
      default: 'Gaya',
      trim: true
    },
    state: {
      type: String,
      required: [true, 'State is required'],
      default: 'Bihar',
      trim: true
    },
    country: {
      type: String,
      default: 'India',
      trim: true
    },
    isServiceable: {
      type: Boolean,
      default: true,
      index: true
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true
    },
    deliveryCharge: {
      type: Number,
      default: 30,
      min: [0, 'Delivery charge cannot be negative']
    },
    freeDeliveryAbove: {
      type: Number,
      default: 499,
      min: [0, 'Free delivery threshold cannot be negative']
    },
    minFreeDeliveryAmount: {
      type: Number,
      default: 499,
      min: [0, 'Free delivery threshold cannot be negative']
    },
    minimumOrderValue: {
      type: Number,
      default: 0,
      min: [0, 'Minimum order value cannot be negative']
    },
    estimatedDeliveryMinDays: {
      type: Number,
      default: 1,
      min: [0, 'Minimum ETA days cannot be negative']
    },
    estimatedDeliveryMaxDays: {
      type: Number,
      default: 2,
      min: [0, 'Maximum ETA days cannot be negative']
    },
    estimatedDays: {
      type: String,
      default: '1-2 Days (Same Day Delivery for Grocery)'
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

// Keep isServiceable & isActive in sync before save
deliveryAreaSchema.pre('save', function (next) {
  if (this.isModified('isServiceable')) {
    this.isActive = this.isServiceable;
  } else if (this.isModified('isActive')) {
    this.isServiceable = this.isActive;
  }
  // Sync minFreeDeliveryAmount and freeDeliveryAbove
  if (this.isModified('freeDeliveryAbove')) {
    this.minFreeDeliveryAmount = this.freeDeliveryAbove;
  } else if (this.isModified('minFreeDeliveryAmount')) {
    this.freeDeliveryAbove = this.minFreeDeliveryAmount;
  }
  // Ensure ETA text is formatted
  if (this.isModified('estimatedDeliveryMinDays') || this.isModified('estimatedDeliveryMaxDays')) {
    if (this.estimatedDeliveryMinDays === this.estimatedDeliveryMaxDays) {
      this.estimatedDays = `${this.estimatedDeliveryMinDays} Day${this.estimatedDeliveryMinDays > 1 ? 's' : ''}`;
    } else {
      this.estimatedDays = `${this.estimatedDeliveryMinDays}-${this.estimatedDeliveryMaxDays} Days`;
    }
  }
  next();
});

const DeliveryArea = mongoose.model('DeliveryArea', deliveryAreaSchema);

export default DeliveryArea;

