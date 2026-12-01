import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '..', '.env') });

import connectDB from '../config/db.js';
import mongoose from 'mongoose';
import Product from '../models/product.model.js';
import Order from '../models/order.model.js';
import StockMovement from '../models/stockMovement.model.js';

async function inspect() {
  await connectDB();

  const multiVariants = await Product.find({ 'variants.1': { $exists: true } }).select('name sku stockQuantity variants').lean();
  console.log('Count of products with >= 2 variants:', multiVariants.length);
  if (multiVariants.length > 0) {
    console.log(JSON.stringify(multiVariants, null, 2));
  }

  const sampleOrders = await Order.find({}).sort({ createdAt: -1 }).limit(3).lean();
  console.log('Sample order items:');
  sampleOrders.forEach(o => {
    console.log(`Order ${o.orderId}:`, JSON.stringify(o.orderItems, null, 2));
  });

  const sampleMovements = await StockMovement.find({}).sort({ createdAt: -1 }).limit(3).lean();
  console.log('Sample stock movements:');
  console.log(JSON.stringify(sampleMovements, null, 2));

  await mongoose.disconnect();
}

inspect().catch(console.error);
