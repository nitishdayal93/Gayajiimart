import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Category from '../models/category.model.js';
import Product from '../models/product.model.js';

dotenv.config();

async function checkDB() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    const categories = await Category.find({});
    console.log('Categories count:', categories.length);
    categories.forEach(c => {
      console.log(`- ID: ${c._id}, Name: "${c.name}", Slug: "${c.slug}", Parent: ${c.parentCategory}`);
    });

    const productsCount = await Product.countDocuments({});
    console.log('\nTotal Products count:', productsCount);

    const organicVegCategory = categories.find(c => 
      c.name.toLowerCase().includes('organic') || c.name.toLowerCase().includes('vegetable')
    );
    if (organicVegCategory) {
      const organicProducts = await Product.find({ category: organicVegCategory._id });
      console.log(`\nProducts under "${organicVegCategory.name}" (${organicVegCategory._id}):`, organicProducts.length);
      organicProducts.forEach(p => console.log(`  - [${p.sku}] ${p.name} (slug: ${p.slug})`));
    } else {
      console.log('\nNo Organic Vegetables category found yet.');
    }

    await mongoose.disconnect();
  } catch (err) {
    console.error('Error:', err);
  }
}

checkDB();
