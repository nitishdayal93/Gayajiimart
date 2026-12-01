import mongoose from 'mongoose';

const refundHistorySchema = new mongoose.Schema(
  {
    refundId: { type: String, required: true },
    amount: { type: Number, required: true, min: 0 },
    reason: { type: String, default: '' },
    status: {
      type: String,
      enum: ['NONE', 'PENDING', 'PARTIALLY_REFUNDED', 'REFUNDED', 'FAILED'],
      default: 'REFUNDED'
    },
    gatewayRefundId: { type: String, default: '' },
    initiatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    createdAt: { type: Date, default: Date.now }
  },
  { _id: true }
);

const paymentSchema = new mongoose.Schema(
  {
    transactionId: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      index: true
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    amount: {
      type: Number,
      required: true,
      min: [0, 'Amount cannot be negative']
    },
    currency: {
      type: String,
      default: 'INR'
    },
    paymentMethod: {
      type: String,
      enum: ['COD', 'RAZORPAY', 'ONLINE', 'OTHER'],
      required: true,
      default: 'COD'
    },
    paymentStatus: {
      type: String,
      enum: ['Pending', 'Authorized', 'Captured', 'Success', 'Failed', 'Cancelled', 'Refunded', 'Partially Refunded'],
      default: 'Pending',
      index: true
    },
    gatewayOrderId: { type: String, default: '' },
    gatewayPaymentId: { type: String, default: '' },
    gatewaySignature: { type: String, default: '' },
    // Backwards compatibility aliases for Razorpay
    razorpayOrderId: { type: String, default: '' },
    razorpayPaymentId: { type: String, default: '' },
    razorpaySignature: { type: String, default: '' },
    captured: {
      type: Boolean,
      default: false
    },
    refundedAmount: {
      type: Number,
      default: 0,
      min: [0, 'Refunded amount cannot be negative']
    },
    refundStatus: {
      type: String,
      enum: ['NONE', 'PENDING', 'PARTIALLY_REFUNDED', 'REFUNDED', 'FAILED'],
      default: 'NONE',
      index: true
    },
    failureReason: { type: String, default: '' },
    refundHistory: [refundHistorySchema],
    paidAt: { type: Date },
    refundedAt: { type: Date }
  },
  {
    timestamps: true
  }
);

// Pre-save hook to keep Razorpay field aliases and paymentStatus in sync
paymentSchema.pre('save', function (next) {
  if (this.gatewayOrderId) this.razorpayOrderId = this.gatewayOrderId;
  if (this.gatewayPaymentId) this.razorpayPaymentId = this.gatewayPaymentId;
  if (this.gatewaySignature) this.razorpaySignature = this.gatewaySignature;
  
  if (this.razorpayOrderId && !this.gatewayOrderId) this.gatewayOrderId = this.razorpayOrderId;
  if (this.razorpayPaymentId && !this.gatewayPaymentId) this.gatewayPaymentId = this.razorpayPaymentId;
  if (this.razorpaySignature && !this.gatewaySignature) this.gatewaySignature = this.razorpaySignature;

  // Auto set captured for Success/Captured/Paid status
  if (['Success', 'Captured', 'Paid'].includes(this.paymentStatus)) {
    this.captured = true;
    if (!this.paidAt) this.paidAt = new Date();
  }

  next();
});

const Payment = mongoose.model('Payment', paymentSchema);

export default Payment;

