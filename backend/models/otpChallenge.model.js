import mongoose from 'mongoose';

const otpChallengeSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: false,
      lowercase: true,
      trim: true,
      index: true,
    },
    phone: {
      type: String,
      required: false,
      index: true,
      trim: true,
    },
    panel: {
      type: String,
      enum: ['CUSTOMER', 'ADMIN', 'AGENT', 'DELIVERY_AGENT'],
      required: true,
      index: true,
    },
    purpose: {
      type: String,
      enum: ['LOGIN', 'REGISTER'],
      default: 'LOGIN',
    },
    channel: {
      type: String,
      enum: ['email', 'sms', 'whatsapp'],
      default: 'email',
      required: true,
    },
    otpHash: {
      type: String,
      required: true,
    },
    attempts: {
      type: Number,
      default: 0,
    },
    maxAttempts: {
      type: Number,
      default: 5,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: true,
    },
    resendAvailableAt: {
      type: Date,
      required: true,
    },
    isUsed: {
      type: Boolean,
      default: false,
      index: true,
    },
    ip: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for fast phone & email OTP challenge verification
otpChallengeSchema.index({ phone: 1, panel: 1, isUsed: 1 });
otpChallengeSchema.index({ email: 1, panel: 1, isUsed: 1 });

// TTL index to automatically purge challenges after 15 minutes
otpChallengeSchema.index({ createdAt: 1 }, { expireAfterSeconds: 900 });

const OtpChallenge = mongoose.model('OtpChallenge', otpChallengeSchema);

export default OtpChallenge;

