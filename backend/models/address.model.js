import mongoose from 'mongoose';

const addressSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      match: [/^[6-9]\d{9}$/, 'Please enter a valid 10-digit Indian mobile number']
    },
    pincode: {
      type: String,
      required: [true, 'PIN code is required'],
      trim: true,
      index: true,
      match: [/^\d{6}$/, 'Please enter a valid 6-digit Indian PIN code']
    },
    addressLine: {
      type: String,
      required: [true, 'Flat / House No. / Building is required'],
      trim: true
    },
    areaLandmark: {
      type: String,
      required: [true, 'Area / Street / Landmark is required'],
      trim: true
    },
    city: {
      type: String,
      default: 'Gaya',
      trim: true,
      required: [true, 'City is required']
    },
    district: {
      type: String,
      default: 'Gaya',
      trim: true
    },
    state: {
      type: String,
      default: 'Bihar',
      trim: true,
      required: [true, 'State is required']
    },
    addressType: {
      type: String,
      enum: ['HOME', 'WORK', 'OTHER'],
      default: 'HOME'
    },
    latitude: {
      type: Number
    },
    longitude: {
      type: Number
    },
    isDefault: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

const Address = mongoose.model('Address', addressSchema);

export default Address;
