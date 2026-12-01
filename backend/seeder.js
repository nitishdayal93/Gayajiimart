import mongoose from 'mongoose';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import User from './models/user.model.js';
import Category from './models/category.model.js';
import Product from './models/product.model.js';
import Banner from './models/banner.model.js';
import DeliveryArea from './models/deliveryArea.model.js';
import Coupon from './models/coupon.model.js';

dotenv.config();

const seedData = async () => {
  try {
    await connectDB();

    console.log('🧹 Cleaning database collections...');
    await User.deleteMany({});
    await Category.deleteMany({});
    await Product.deleteMany({});
    await Banner.deleteMany({});
    await DeliveryArea.deleteMany({});
    await Coupon.deleteMany({});

    console.log('👤 Seeding Users & Admins...');
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@gayajiimart.com';
    const adminPassword = process.env.ADMIN_PASSWORD || 'AdminPassword123!';

    const admin = await User.create({
      name: 'Super Admin',
      email: adminEmail,
      mobile: '9988776655',
      password: adminPassword,
      role: 'SUPER_ADMIN',
      status: 'active'
    });

    const sampleCustomer = await User.create({
      name: 'Amit Kumar',
      email: 'customer@gayajiimart.com',
      mobile: '9876543210',
      password: 'UserPassword123!',
      role: 'CUSTOMER',
      status: 'active'
    });

    console.log('🏷️ Seeding Categories...');
    const categoriesData = [
      {
        name: 'Gaya Special Products',
        description: 'Authentic local Gaya sweets, handloom, and traditional delicacies',
        image: 'https://images.unsplash.com/photo-1599488615731-7e5c2823ff28?auto=format&fit=crop&w=600&q=80',
        displayOrder: 1
      },
      {
        name: 'Grocery & Food',
        description: 'Daily fresh vegetables, fruits, staples, and packaged foods',
        image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=80',
        displayOrder: 2
      },
      {
        name: 'Electronics',
        description: 'Mobiles, laptops, accessories, and home appliances',
        image: 'https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=600&q=80',
        displayOrder: 3
      },
      {
        name: 'Home & Kitchen',
        description: 'Cookware, dining, home decor, and cleaning essentials',
        image: 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=600&q=80',
        displayOrder: 4
      },
      {
        name: 'Fashion & Apparel',
        description: 'Men, women, and kids clothing and accessories',
        image: 'https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=600&q=80',
        displayOrder: 5
      },
      {
        name: 'Beauty & Personal Care',
        description: 'Skincare, haircare, wellness, and grooming products',
        image: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=600&q=80',
        displayOrder: 6
      }
    ];

    const createdCategories = await Category.insertMany(categoriesData);
    const catMap = {};
    createdCategories.forEach(c => { catMap[c.name] = c._id; });

    console.log('📦 Seeding Products...');
    const productsData = [
      {
        name: 'Famous Gaya White Tilkut (Sesame Sweet) 500g',
        sku: 'GJM-TILKUT-500',
        category: catMap['Gaya Special Products'],
        subcategory: 'Traditional Delicacies',
        brand: 'Gaya Heritage Sweets',
        description: 'Crispy, delicious, authentic Gaya Tilkut handcrafted with premium white sesame seeds and pure sugar/jaggery in Ramna, Gaya.',
        specifications: [
          { key: 'Origin', value: 'Ramna, Gaya, Bihar' },
          { key: 'Weight', value: '500 Grams' },
          { key: 'Shelf Life', value: '90 Days' }
        ],
        images: ['https://images.unsplash.com/photo-1599488615731-7e5c2823ff28?auto=format&fit=crop&w=800&q=80'],
        price: 240,
        discountPrice: 210,
        stockQuantity: 50,
        unit: 'pack',
        isGayaSpecial: true,
        isFeatured: true,
        isBestSeller: true,
        ratings: 4.9,
        numReviews: 48
      },
      {
        name: 'Special Gaya Anarsa (Gur & Rice Flour Sweet) 1kg',
        sku: 'GJM-ANARSA-1KG',
        category: catMap['Gaya Special Products'],
        subcategory: 'Traditional Delicacies',
        brand: 'Gaya Sweets',
        description: 'Mouthwatering traditional Bihari Anarsa fried in pure desi ghee and coated with sesame seeds.',
        specifications: [
          { key: 'Weight', value: '1 Kg' },
          { key: 'Ghee Type', value: 'Pure Cow Desi Ghee' }
        ],
        images: ['https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=800&q=80'],
        price: 450,
        discountPrice: 399,
        stockQuantity: 30,
        unit: 'kg',
        isGayaSpecial: true,
        isFeatured: true,
        ratings: 4.8,
        numReviews: 32
      },
      {
        name: 'Fresh Farm Potatoes (Aloo) - Local Bihar 5kg',
        sku: 'GJM-ALOO-5KG',
        category: catMap['Grocery & Food'],
        subcategory: 'Fresh Vegetables',
        brand: 'Farm Fresh Gaya',
        description: 'Farm fresh organically grown potatoes sourced directly from farmers around Gaya.',
        specifications: [
          { key: 'Weight', value: '5 Kg' },
          { key: 'Type', value: 'Fresh Local Produce' }
        ],
        images: ['https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=800&q=80'],
        price: 120,
        discountPrice: 99,
        stockQuantity: 100,
        unit: 'pack',
        isBestSeller: true,
        ratings: 4.6,
        numReviews: 25
      },
      {
        name: 'Fortune Sunlite Refined Sunflower Oil 1L Pouch',
        sku: 'GJM-OIL-FORT-1L',
        category: catMap['Grocery & Food'],
        subcategory: 'Cooking Oil & Ghee',
        brand: 'Fortune',
        description: 'Light, healthy and easy to digest refined sunflower oil enriched with Vitamins A & D.',
        specifications: [
          { key: 'Volume', value: '1 Litre' },
          { key: 'Container', value: 'Pouch' }
        ],
        images: ['https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=800&q=80'],
        price: 155,
        discountPrice: 139,
        stockQuantity: 60,
        unit: 'pouch',
        ratings: 4.7,
        numReviews: 19
      },
      {
        name: 'Realme Narzo 60x 5G (Stellar Green, 6GB RAM, 128GB Storage)',
        sku: 'GJM-MOB-REALME-5G',
        category: catMap['Electronics'],
        subcategory: 'Mobiles & Accessories',
        brand: 'Realme',
        description: 'High performance 5G smartphone with 50MP AI Camera, 33W SUPERVOOC Charge and 120Hz Dynamic Display.',
        specifications: [
          { key: 'RAM', value: '6 GB' },
          { key: 'Storage', value: '128 GB' },
          { key: 'Battery', value: '5000 mAh' }
        ],
        images: ['https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=80'],
        price: 14999,
        discountPrice: 12999,
        stockQuantity: 15,
        unit: 'piece',
        isFeatured: true,
        isBestSeller: true,
        ratings: 4.5,
        numReviews: 14
      },
      {
        name: 'Hawkins Contura 3 Litre Pressure Cooker (Aluminium)',
        sku: 'GJM-KIT-COOKER-3L',
        category: catMap['Home & Kitchen'],
        subcategory: 'Cookware',
        brand: 'Hawkins',
        description: 'Hard anodised body pressure cooker with inner lid mechanism designed for safety and quick cooking.',
        specifications: [
          { key: 'Capacity', value: '3 Litres' },
          { key: 'Material', value: 'Aluminium' }
        ],
        images: ['https://images.unsplash.com/photo-1584992236310-6edddc08acff?auto=format&fit=crop&w=800&q=80'],
        price: 1650,
        discountPrice: 1450,
        stockQuantity: 20,
        unit: 'piece',
        ratings: 4.8,
        numReviews: 22
      }
    ];

    await Product.insertMany(productsData);

    console.log('🖼️ Seeding Home Banners...');
    const bannersData = [
      {
        title: 'Gaya Ka Apna Online Mart',
        subtitle: 'Get fresh groceries, daily staples, & famous Gaya specials delivered to your doorstep in 2 hours!',
        image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=80',
        ctaText: 'Shop Groceries Now',
        targetUrl: '/shop?category=Grocery+%26+Food',
        order: 1
      },
      {
        title: 'Authentic Gaya Specials',
        subtitle: 'Original Ramna White Tilkut, Anarsa & Handloom delivered fresh across Bihar',
        image: 'https://images.unsplash.com/photo-1599488615731-7e5c2823ff28?auto=format&fit=crop&w=1200&q=80',
        ctaText: 'Explore Gaya Specials',
        targetUrl: '/shop?gayaSpecial=true',
        order: 2
      }
    ];

    await Banner.insertMany(bannersData);

    console.log('🚚 Seeding Gaya Delivery PIN Codes...');
    const deliveryAreas = [
      { pincode: '823001', areaName: 'Rampur & Station Road', city: 'Gaya', deliveryCharge: 30, minFreeDeliveryAmount: 499 },
      { pincode: '823002', areaName: 'Chowk & Ramna', city: 'Gaya', deliveryCharge: 30, minFreeDeliveryAmount: 499 },
      { pincode: '823003', areaName: 'Bodh Gaya', city: 'Bodh Gaya', deliveryCharge: 40, minFreeDeliveryAmount: 599 },
      { pincode: '823004', areaName: 'Manpur & Buniadganj', city: 'Gaya', deliveryCharge: 35, minFreeDeliveryAmount: 499 },
      { pincode: '823005', areaName: 'AP Colony & Medical College', city: 'Gaya', deliveryCharge: 30, minFreeDeliveryAmount: 499 }
    ];

    await DeliveryArea.insertMany(deliveryAreas);

    console.log('🎟️ Seeding Coupons...');
    const coupons = [
      {
        code: 'WELCOME100',
        description: 'Get ₹100 Flat off on your first order above ₹500',
        discountType: 'FIXED',
        discountValue: 100,
        minOrderAmount: 500,
        expiryDate: new Date('2027-12-31')
      },
      {
        code: 'GAYA15',
        description: 'Get 15% off up to ₹200 on all Gaya Special items',
        discountType: 'PERCENTAGE',
        discountValue: 15,
        minOrderAmount: 300,
        maxDiscountAmount: 200,
        expiryDate: new Date('2027-12-31')
      }
    ];

    await Coupon.insertMany(coupons);

    console.log('✅ DATABASE SEEDING COMPLETED SUCCESSFULLY!');
    console.log(`🔑 Admin Credentials: ${adminEmail} / ${adminPassword}`);
    console.log(`🔑 Customer Credentials: customer@gayajiimart.com / UserPassword123!`);
    process.exit(0);
  } catch (error) {
    console.error('❌ Database Seeding Failed:', error);
    process.exit(1);
  }
};

seedData();
