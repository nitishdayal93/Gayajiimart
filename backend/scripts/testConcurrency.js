import mongoose from 'mongoose';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import fetch from 'node-fetch'; 
import '../models/user.model.js';
import '../models/product.model.js';
import '../models/category.model.js';
import '../models/address.model.js';
import '../models/deliveryArea.model.js';
import '../models/cart.model.js';
import '../models/setting.model.js';
import '../models/order.model.js';

dotenv.config();

const API_URL = 'http://localhost:5000/api';

async function runTest() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to DB');

    // 1. Setup Test Data
    const User = mongoose.model('User');
    const Product = mongoose.model('Product');
    const Category = mongoose.model('Category');
    const Address = mongoose.model('Address');
    const DeliveryArea = mongoose.model('DeliveryArea');
    const Cart = mongoose.model('Cart');
    const StoreSettings = mongoose.model('StoreSettings');

    // Setup Store Settings
    let settings = await StoreSettings.findOne();
    if (!settings) {
      settings = await StoreSettings.create({});
    }
    settings.store.storeStatus = 'OPEN';
    settings.store.minimumOrderAmount = 0;
    await settings.save();

    // Create User
    const testEmail = `test_concurrent_${Date.now()}@example.com`;
    const user = await User.create({
      name: 'Concurrent Tester',
      email: testEmail,
      mobile: `99999${Math.floor(10000 + Math.random() * 90000)}`,
      password: 'Password123!',
      role: 'user'
    });

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '1h' });

    // Create Category
    let category = await Category.findOne({ name: 'Test Category' });
    if (!category) {
      category = await Category.create({ name: 'Test Category', slug: `test-cat-${Date.now()}` });
    }

    // Create Product (Stock: 5)
    const product = await Product.create({
      name: `Concurrent Test Product ${Date.now()}`,
      description: 'Test desc',
      price: 100,
      stockQuantity: 5,
      sku: `TEST-SKU-${Date.now()}`,
      category: category._id,
      images: ['test.jpg']
    });

    // Create Delivery Area
    let deliveryArea = await DeliveryArea.findOne({ pincode: '823001' });
    if (!deliveryArea) {
      deliveryArea = await DeliveryArea.create({
        pincode: '823001',
        areaName: 'Test Area',
        city: 'Gaya',
        state: 'Bihar',
        isActive: true,
        isServiceable: true,
        minimumOrderValue: 0
      });
    }

    // Create Address
    const address = await Address.create({
      user: user._id,
      fullName: 'Test User',
      phone: '9999999999',
      pincode: '823001',
      addressLine: '123 Test St',
      city: 'Gaya',
      state: 'Bihar'
    });

    // Add to Cart
    let cart = await Cart.findOne({ user: user._id });
    if (!cart) cart = new Cart({ user: user._id, items: [] });
    cart.items.push({ product: product._id, quantity: 3 });
    await cart.save();

    console.log('--- TEST 1: Simulate concurrent order requests (Stock 5, Request 2x3) ---');

    const placeOrder = async () => {
      const res = await fetch(`${API_URL}/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          addressId: address._id.toString(),
          paymentMethod: 'COD'
        })
      });
      const data = await res.json();
      return { status: res.status, data };
    };

    const user2 = await User.create({
      name: 'Concurrent Tester 2',
      email: `test_concurrent2_${Date.now()}@example.com`,
      mobile: `88888${Math.floor(10000 + Math.random() * 90000)}`,
      password: 'Password123!',
      role: 'user'
    });
    const token2 = jwt.sign({ id: user2._id }, process.env.JWT_SECRET, { expiresIn: '1h' });

    const address2 = await Address.create({
      user: user2._id,
      fullName: 'Test User 2',
      phone: '8888888888',
      pincode: '823001',
      addressLine: '456 Test St',
      city: 'Gaya',
      state: 'Bihar'
    });

    let cart2 = new Cart({ user: user2._id, items: [{ product: product._id, quantity: 3 }] });
    await cart2.save();

    const placeOrder2 = async () => {
      const res = await fetch(`${API_URL}/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token2}`
        },
        body: JSON.stringify({
          addressId: address2._id.toString(),
          paymentMethod: 'COD'
        })
      });
      const data = await res.json();
      return { status: res.status, data };
    };

    console.log('Sending 2 concurrent requests for quantity 3 each...');
    const results = await Promise.all([placeOrder(), placeOrder2()]);
    
    console.log('Results:', results.map(r => ({ status: r.status, success: r.data.success, message: r.data.message })));

    const updatedProduct = await Product.findById(product._id);
    console.log(`Final stock for product: ${updatedProduct.stockQuantity} (Expected: 2)`);
    
    const Order = mongoose.model('Order');
    const orderCount = await Order.countDocuments({ 'orderItems.product': product._id });
    console.log(`Total successful orders for product: ${orderCount} (Expected: 1)`);

    // Clean up
    await mongoose.disconnect();
    console.log('Test complete');
    process.exit(0);
  } catch (error) {
    console.error('Test failed:', error);
    process.exit(1);
  }
}

// Run test directly since backend is already running on port 5000
runTest();
