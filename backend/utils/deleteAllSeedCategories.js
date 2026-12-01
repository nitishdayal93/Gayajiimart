import Category from '../models/category.model.js';
import Product from '../models/product.model.js';

export const deleteAllSeedCategoriesAndProducts = async () => {
  try {
    console.log('🧹 Clearing all seeded categories and products...');

    // Delete all categories
    const catDelResult = await Category.deleteMany({});
    console.log(`🗑️ Deleted ${catDelResult.deletedCount} total category documents from MongoDB.`);

    // Delete all products created from seed
    const prodDelResult = await Product.deleteMany({});
    console.log(`🗑️ Deleted ${prodDelResult.deletedCount} total product documents from MongoDB.`);

    console.log('✅ "Shop by Category" and MongoDB Catalog are now 100% clean!');
  } catch (error) {
    console.error('❌ Error clearing catalog categories:', error);
  }
};
