import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: false,
      sparse: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please provide a valid email address'],
    },
    mobile: {
      type: String,
      required: false,
      unique: true,
      sparse: true,
      trim: true,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    isMobileVerified: {
      type: Boolean,
      default: false,
    },
    authProvider: {
      type: String,
      enum: ['email_otp', 'legacy', 'google', 'password', 'mobile_otp'],
      default: 'mobile_otp',
    },
    password: {
      type: String,
      required: false,
      minlength: [8, 'Password must be at least 8 characters long'],
      select: false, // Never return password in queries by default
    },
    role: {
      type: String,
      enum: ['user', 'admin', 'CUSTOMER', 'SUPER_ADMIN', 'ADMIN', 'PRODUCT_MANAGER', 'ORDER_MANAGER', 'DELIVERY_MANAGER', 'DELIVERY_AGENT'],
      default: 'CUSTOMER',
    },
    status: {
      type: String,
      enum: ['active', 'blocked', 'inactive', 'deactivated'],
      default: 'active',
    },
    agentApprovalStatus: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'ACTIVE', 'REJECTED', 'BLOCKED', 'DEACTIVATED'],
      default: function () {
        return this && this.role === 'DELIVERY_AGENT' ? 'PENDING' : undefined;
      },
    },
    agentId: {
      type: String,
      unique: true,
      sparse: true,
      uppercase: true,
      trim: true,
    },
    googleSub: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    resetPasswordToken: {
      type: String,
      default: null,
    },
    resetPasswordExpires: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Encrypt password before saving
userSchema.pre('save', async function (next) {
  if (!this.password || !this.isModified('password')) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare entered password with hashed password in database
userSchema.methods.matchPassword = async function (enteredPassword) {
  if (!this.password) {
    return false;
  }
  return await bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model('User', userSchema);

export default User;
