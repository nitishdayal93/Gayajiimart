import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    userName: { type: String, required: true },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      index: true
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order'
    },
    rating: {
      type: Number,
      required: [true, 'Rating is required'],
      min: [1, 'Rating must be at least 1 star'],
      max: [5, 'Rating cannot exceed 5 stars'],
      validate: {
        validator: Number.isInteger,
        message: 'Rating must be an integer between 1 and 5'
      }
    },
    title: { type: String, default: '', trim: true },
    comment: {
      type: String,
      required: [true, 'Review comment is required'],
      trim: true
    },
    images: [{ type: String }],
    isVerifiedPurchase: {
      type: Boolean,
      default: false,
      index: true
    },
    status: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED', 'approved', 'pending', 'hidden'],
      default: 'PENDING',
      index: true
    },
    moderationReason: { type: String, default: '', trim: true },
    moderatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    moderatedAt: { type: Date }
  },
  {
    timestamps: true
  }
);

// Pre-save normalization helper to uppercase status
reviewSchema.pre('save', function (next) {
  if (this.isModified('status') && this.status) {
    if (this.status === 'approved') this.status = 'APPROVED';
    if (this.status === 'pending') this.status = 'PENDING';
    if (this.status === 'hidden') this.status = 'REJECTED';
  }
  next();
});

const Review = mongoose.model('Review', reviewSchema);

export default Review;

