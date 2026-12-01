import mongoose from 'mongoose';
import generateSlug from '../utils/slugify.js';

const specificationSchema = new mongoose.Schema({
  key: { type: String, required: true },
  value: { type: String, required: true }
}, { _id: false });

const variantSchema = new mongoose.Schema({
  unit: { type: String, required: true },
  label: { type: String, trim: true, default: '' },
  weight: { type: String, default: '' }, // optional, for more specific weight values
  price: { type: Number, required: true, min: [0, 'Price cannot be negative'] },
  discountPrice: { type: Number, default: 0, min: [0, 'Discount price cannot be negative'] },
  discountPercent: { type: Number, default: 0 },
  stockQuantity: { type: Number, required: true, default: 10, min: [0, 'Stock cannot be negative'] },
  sku: { type: String, trim: true, index: true },
  status: { type: String, enum: ['active', 'inactive'], default: 'active', index: true },
  isActive: { type: Boolean, default: true, index: true }
});

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: [200, 'Product name cannot exceed 200 characters'],
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    sku: {
      type: String,
      required: [true, 'SKU is required'],
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Product category is required'],
      index: true,
    },
    subcategory: {
      type: String,
      default: '',
      trim: true,
    },
    brand: {
      type: String,
      default: 'Gaya Jii Mart',
      trim: true,
      index: true,
    },
    shortDescription: {
      type: String,
      default: '',
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Product description is required'],
      trim: true,
    },
    specifications: [specificationSchema],
    variants: [variantSchema],
    images: [
      {
        type: String,
        required: true,
      },
    ],
    price: {
      type: Number,
      required: [true, 'MRP Price is required'],
      min: [0, 'Price cannot be negative'],
    },
    discountPrice: {
      type: Number,
      default: 0,
      min: [0, 'Discount price cannot be negative'],
    },
    discountPercent: {
      type: Number,
      default: 0,
    },
    taxGst: {
      type: Number,
      default: 0, // Percentage e.g. 5, 12, 18
    },
    stockQuantity: {
      type: Number,
      required: [true, 'Stock quantity is required'],
      min: [0, 'Stock quantity cannot be negative'],
      default: 10,
    },
    lowStockThreshold: {
      type: Number,
      default: 5,
      min: [0, 'Low stock threshold cannot be negative'],
    },
    unit: {
      type: String,
      default: 'piece', // e.g. kg, g, pack, piece, litre
    },
    weight: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
      index: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },
    isBestSeller: {
      type: Boolean,
      default: false,
      index: true,
    },
    isNewArrival: {
      type: Boolean,
      default: false,
      index: true,
    },
    isGayaSpecial: {
      type: Boolean,
      default: false,
      index: true,
    },
    ratings: {
      type: Number,
      default: 4.5,
      min: 0,
      max: 5,
    },
    numReviews: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

productSchema.pre('validate', function (next) {
  if (this.isModified('name') || !this.slug) {
    this.slug = generateSlug(this.name) + '-' + Math.floor(1000 + Math.random() * 9000);
  }
  // Keep product stock consistent with variants when variants are present
  if (this.variants && this.variants.length > 0) {
    this.stockQuantity = this.variants.reduce((sum, v) => sum + (Number(v.stockQuantity) || 0), 0);
  }
  next();
});

productSchema.index({ name: 'text', brand: 'text', description: 'text' });

const Product = mongoose.model('Product', productSchema);

export default Product;
