import Category from '../models/category.model.js';

export const cleanupUserSpecifiedCategories = async () => {
  try {
    console.log('🧹 Removing requested categories from Category Management...');

    const slugsToDelete = [
      
      'dry-fruits-nuts',
      'electronics',
      'mobiles-accessories',
      'computers-laptops',
      'home-kitchen',
      'fashion',
      'beauty-personal-care',
      'baby-kids',
      'books-stationery',
      'electrical'
    ];

    // Find parent categories matching these slugs
    const targetCategories = await Category.find({
      $or: [
        { slug: { $in: slugsToDelete } }
      ]
    }).select('_id name slug');

    const targetIds = targetCategories.map(c => c._id);

    // Delete subcategories belonging to these parent categories
    const subcatResult = await Category.deleteMany({ parentCategory: { $in: targetIds } });
    console.log(`🗑️ Deleted ${subcatResult.deletedCount} subcategories.`);

    // Delete the target categories themselves
    const catResult = await Category.deleteMany({ _id: { $in: targetIds } });
    console.log(`🗑️ Deleted ${catResult.deletedCount} main categories requested by user.`);

    console.log('✅ Category Cleanup Completed Successfully.');
  } catch (error) {
    console.error('❌ Error during category cleanup:', error);
  }
};
