import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../.env') });

const DeliveryAreaSchema = new mongoose.Schema({
  pincode: String,
  areaName: String,
  city: String,
  district: String,
  state: String,
  country: String,
  isServiceable: Boolean,
  isActive: Boolean,
  deliveryCharge: Number,
  freeDeliveryAbove: Number,
  minFreeDeliveryAmount: Number,
  minimumOrderValue: Number,
  estimatedDeliveryMinDays: Number,
  estimatedDeliveryMaxDays: Number,
}, { timestamps: true, strict: false });

const DeliveryArea = mongoose.models.DeliveryArea || mongoose.model('DeliveryArea', DeliveryAreaSchema);

const fixDeliveryArea = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/gayajiimart');
    
    // 1. Delete all existing delivery areas
    await DeliveryArea.deleteMany({});
    
    // 2. Create the exact area the user wants (823001)
    await DeliveryArea.create({
      pincode: '823001',
      areaName: 'Gaya Local Service Area',
      city: 'Gaya',
      district: 'Gaya',
      state: 'Bihar',
      country: 'India',
      isServiceable: true,
      isActive: true,
      deliveryCharge: 30,
      freeDeliveryAbove: 499,
      minFreeDeliveryAmount: 499,
      minimumOrderValue: 0,
      estimatedDeliveryMinDays: 1,
      estimatedDeliveryMaxDays: 2
    });

    console.log('Successfully configured 823001 as the only serviceable delivery area!');
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
};

fixDeliveryArea();
