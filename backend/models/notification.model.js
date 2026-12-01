import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null, // Null means broadcast to admins
      index: true
    },
    recipientRole: {
      type: String,
      enum: ['USER', 'ADMIN', 'ALL', 'SUPER_ADMIN', 'PRODUCT_MANAGER', 'ORDER_MANAGER', 'DELIVERY_MANAGER'],
      default: 'ADMIN',
      index: true
    },
    type: {
      type: String,
      enum: [
        'ORDER_CREATED',
        'ORDER_STATUS_CHANGED',
        'ORDER_CANCELLED',
        'PAYMENT_RECEIVED',
        'PAYMENT_FAILED',
        'REFUND_CREATED',
        'LOW_STOCK',
        'OUT_OF_STOCK',
        'REVIEW_SUBMITTED',
        'REVIEW_APPROVED',
        'REVIEW_REJECTED',
        'DELIVERY_UPDATE',
        'COUPON_CREATED',
        'PROMO',
        'SYSTEM',
        'ORDER'
      ],
      default: 'SYSTEM',
      index: true
    },
    title: {
      type: String,
      required: [true, 'Notification title is required'],
      trim: true
    },
    message: {
      type: String,
      required: [true, 'Notification message is required'],
      trim: true
    },
    link: {
      type: String,
      default: '',
      trim: true
    },
    entityType: {
      type: String,
      enum: ['ORDER', 'PAYMENT', 'PRODUCT', 'REVIEW', 'DELIVERY', 'COUPON', 'CUSTOMER', 'SYSTEM'],
      default: 'SYSTEM'
    },
    entityId: {
      type: String,
      default: ''
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true
    },
    readAt: {
      type: Date
    },
    priority: {
      type: String,
      enum: ['LOW', 'NORMAL', 'HIGH', 'CRITICAL'],
      default: 'NORMAL',
      index: true
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    }
  },
  {
    timestamps: true
  }
);

// Compound index for fast querying of recipient unread notifications
notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ recipientRole: 1, isRead: 1, createdAt: -1 });

const Notification = mongoose.model('Notification', notificationSchema);

export default Notification;

