import dotenv from 'dotenv';
import connectDB from '../config/db.js';
import Category from '../models/category.model.js';
import Product from '../models/product.model.js';
import generateSlug from './slugify.js';

dotenv.config();

// List of SKUs specifically created in the latest catalog setup
const LATEST_SKUS = [
  'GJM-VEG-POTATO-1KG',
  'GJM-VEG-ONION-1KG',
  'GJM-VEG-TOMATO-1KG',
  'GJM-VEG-CAULI-1PC',
  'GJM-VEG-CABBAGE-1PC',
  'GJM-VEG-PALAK-250G',
  'GJM-VEG-PEAS-500G',
  'GJM-VEG-BRINJAL-500G',
  'GJM-VEG-BHINDI-500G',
  'GJM-FRU-APPLE-1KG',
  'GJM-FRU-BANANA-1DOZ',
  'GJM-FRU-ORANGE-1KG',
  'GJM-FRU-PAPAYA-1PC',
  'GJM-FRU-GUAVA-1KG',
  'GJM-FRU-ANAR-500G',
  'GJM-GRO-CHANADAL-1KG',
  'GJM-GRO-MASOOR-1KG',
  'GJM-GRO-MOONG-1KG',
  'GJM-GRO-ALMOND-250G',
  'GJM-GRO-RAISIN-250G',
  'GJM-DAI-MILKFC-1L',
  'GJM-DAI-MILKTN-1L',
  'GJM-DAI-CURD-400G',
  'GJM-DAI-PANEER-200G',
  'GJM-DAI-GHEE-500ML',
  'GJM-DAI-BREAD-400G',
  'GJM-SNA-MARIE-250G',
  'GJM-SNA-BHUJIA-400G',
  'GJM-SNA-TEA-500G',
  'GJM-SNA-JUICE-1L',
  'GJM-SPI-HALDI-200G',
  'GJM-SPI-MIRCH-200G',
  'GJM-SPI-JEERA-200G',
  'GJM-SPI-GARAM-100G',
  'GJM-HOU-VIM-500ML',
  'GJM-HOU-LYSOL-1L',
  'GJM-RAD-BASMATI-5KG',
  'GJM-RAD-SONA-5KG',
  'GJM-RAD-ATTA-5KG',
  'GJM-GAY-SATTU-500G',
  'GJM-GAY-TILKUT-500G',
  'GJM-GAY-KHAJA-400G',
  'GJM-GAY-CHURA-1KG'
];

// List of category slugs created strictly in the latest catalog setup
const LATEST_CATEGORY_SLUGS = [
  'organic-vegetables',
  'organic-groceries',
  'household-essentials',
  'rice-atta-dal',
  'gaya-local-specialties'
];

// Original pre-existing categories
const ORIGINAL_CATEGORIES = [
  { name: 'Grocery & Food', slug: 'grocery-food', description: 'Everyday pantry essentials, pulses, grains, and staples.', displayOrder: 1 },
  { name: 'Fresh Vegetables', slug: 'fresh-vegetables', description: 'Farm-fresh vegetables delivered daily in Gaya.', displayOrder: 2 },
  { name: 'Fresh Fruits', slug: 'fresh-fruits', description: 'Seasonal and organic fresh fruits.', displayOrder: 3 },
  { name: 'Dairy & Bakery', slug: 'dairy-bakery', description: 'Fresh milk, paneer, curd, butter, and oven-fresh breads.', displayOrder: 4 },
  { name: 'Atta, Rice & Dal', slug: 'atta-rice-dal', description: 'Premium quality flour, rice varieties, and essential pulses.', displayOrder: 5 },
  { name: 'Masala & Spices', slug: 'masala-spices', description: 'Authentic Indian whole and ground spices.', displayOrder: 6 },
  { name: 'Cooking Oil & Ghee', slug: 'cooking-oil-ghee', description: 'Pure mustard oil, refined oils, and pure desi ghee.', displayOrder: 7 },
  { name: 'Snacks & Biscuits', slug: 'snacks-biscuits', description: 'Namkeen, biscuits, chips, and quick bites.', displayOrder: 8 },
  { name: 'Tea, Coffee & Beverages', slug: 'tea-coffee-beverages', description: 'Premium tea leaves, instant coffee, juices, and soft drinks.', displayOrder: 9 },
  { name: 'Dry Fruits & Nuts', slug: 'dry-fruits-nuts', description: 'Almonds, cashews, raisins, walnuts, and healthy seeds.', displayOrder: 10 },
  { name: 'Electronics', slug: 'electronics', description: 'Home appliances, entertainment devices, and gadgets.', displayOrder: 11 },
  { name: 'Mobiles & Accessories', slug: 'mobiles-accessories', description: 'Smartphones, chargers, earphones, covers, and accessories.', displayOrder: 12 },
  { name: 'Computers & Laptops', slug: 'computers-laptops', description: 'Laptops, computer peripherals, and storage devices.', displayOrder: 13 },
  { name: 'Home & Kitchen', slug: 'home-kitchen', description: 'Cookware, kitchenware, storage, and home decor items.', displayOrder: 14 },
  { name: 'Fashion', slug: 'fashion', description: 'Clothing, footwear, and accessories for men, women, and kids.', displayOrder: 15 },
  { name: 'Beauty & Personal Care', slug: 'beauty-personal-care', description: 'Skincare, haircare, personal hygiene, and grooming products.', displayOrder: 16 },
  { name: 'Baby & Kids', slug: 'baby-kids', description: 'Baby food, diapers, toys, and childcare essentials.', displayOrder: 17 },
  { name: 'Books & Stationery', slug: 'books-stationery', description: 'School books, notebooks, pens, and office stationery.', displayOrder: 18 },
  { name: 'Electrical', slug: 'electrical', description: 'Wiring, LED bulbs, switches, and electrical fittings.', displayOrder: 19 },
  { name: 'Automotive', slug: 'automotive', description: 'Bike and car maintenance accessories.', displayOrder: 20 },
  { name: 'Agriculture & Gardening', slug: 'agriculture-gardening', description: 'Seeds, plant fertilizers, pots, and gardening tools.', displayOrder: 21 },
  { name: 'Gaya Special Products', slug: 'gaya-special-products', description: 'Famous local Gaya Tilkut, Anarsa, handicrafts, and specialties.', displayOrder: 22 }
];

export const rollbackLatestCatalog = async () => {
  try {
    console.log('🔄 Starting Rollback of Latest Catalog Data...');

    // 1. Remove ONLY the products added by the latest catalog setup
    const productDelResult = await Product.deleteMany({ sku: { $in: LATEST_SKUS } });
    console.log(`🗑️ Removed ${productDelResult.deletedCount} newly created products.`);

    // 2. Find and delete subcategories created in latest setup
    const latestParents = await Category.find({ slug: { $in: LATEST_CATEGORY_SLUGS } }).select('_id');
    const parentIds = latestParents.map(p => p._id);
    
    const subcatDelResult = await Category.deleteMany({ parentCategory: { $in: parentIds } });
    console.log(`🗑️ Removed ${subcatDelResult.deletedCount} newly created subcategories.`);

    // 3. Remove ONLY the top-level categories created in latest setup
    const catDelResult = await Category.deleteMany({ slug: { $in: LATEST_CATEGORY_SLUGS } });
    console.log(`🗑️ Removed ${catDelResult.deletedCount} newly created top-level categories.`);

    // 4. Restore Fish & Meat status to active
    const fishMeatRes = await Category.updateMany(
      { name: { $regex: /fish|meat/i } },
      { $set: { status: 'active' } }
    );
    console.log(`✅ Restored Fish and Meat category status (${fishMeatRes.modifiedCount} modified).`);

    // 5. Restore Potato and Onion status to active
    const potatoOnionRes = await Category.updateMany(
      { name: { $regex: /potato.*onion/i } },
      { $set: { status: 'active', parentCategory: null } }
    );
    console.log(`✅ Restored Potato and Onion category status (${potatoOnionRes.modifiedCount} modified).`);

    // 6. Ensure original 22 categories are active in MongoDB
    for (const cat of ORIGINAL_CATEGORIES) {
      await Category.findOneAndUpdate(
        { slug: cat.slug },
        {
          name: cat.name,
          slug: cat.slug,
          description: cat.description,
          displayOrder: cat.displayOrder,
          status: 'active',
          parentCategory: null
        },
        { upsert: true, new: true }
      );
    }
    console.log('✅ Original category structure verified and restored in MongoDB.');

  } catch (error) {
    console.error('❌ Error during catalog rollback:', error);
  }
};
