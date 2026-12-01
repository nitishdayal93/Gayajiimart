import dotenv from 'dotenv';
import connectDB from '../config/db.js';
import Category from '../models/category.model.js';
import generateSlug from './slugify.js';

dotenv.config();

const initialCategories = [
  { name: 'Grocery & Food', description: 'Everyday pantry essentials, pulses, grains, and staples.', displayOrder: 1 },
  { name: 'Fresh Vegetables', description: 'Farm-fresh vegetables delivered daily in Gaya.', displayOrder: 2 },
  { name: 'Fresh Fruits', description: 'Seasonal and organic fresh fruits.', displayOrder: 3 },
  { name: 'Dairy & Bakery', description: 'Fresh milk, paneer, curd, butter, and oven-fresh breads.', displayOrder: 4 },
  { name: 'Atta, Rice & Dal', description: 'Premium quality flour, rice varieties, and essential pulses.', displayOrder: 5 },
  { name: 'Masala & Spices', description: 'Authentic Indian whole and ground spices.', displayOrder: 6 },
  { name: 'Cooking Oil & Ghee', description: 'Pure mustard oil, refined oils, and pure desi ghee.', displayOrder: 7 },
  { name: 'Snacks & Biscuits', description: 'Namkeen, biscuits, chips, and quick bites.', displayOrder: 8 },
  { name: 'Tea, Coffee & Beverages', description: 'Premium tea leaves, instant coffee, juices, and soft drinks.', displayOrder: 9 },
  { name: 'Dry Fruits & Nuts', description: 'Almonds, cashews, raisins, walnuts, and healthy seeds.', displayOrder: 10 },
  { name: 'Electronics', description: 'Home appliances, entertainment devices, and gadgets.', displayOrder: 11 },
  { name: 'Mobiles & Accessories', description: 'Smartphones, chargers, earphones, covers, and accessories.', displayOrder: 12 },
  { name: 'Computers & Laptops', description: 'Laptops, computer peripherals, and storage devices.', displayOrder: 13 },
  { name: 'Home & Kitchen', description: 'Cookware, kitchenware, storage, and home decor items.', displayOrder: 14 },
  { name: 'Fashion', description: 'Clothing, footwear, and accessories for men, women, and kids.', displayOrder: 15 },
  { name: 'Beauty & Personal Care', description: 'Skincare, haircare, personal hygiene, and grooming products.', displayOrder: 16 },
  { name: 'Baby & Kids', description: 'Baby food, diapers, toys, and childcare essentials.', displayOrder: 17 },
  { name: 'Books & Stationery', description: 'School books, notebooks, pens, and office stationery.', displayOrder: 18 },
  { name: 'Electrical', description: 'Wiring, LED bulbs, switches, and electrical fittings.', displayOrder: 19 },
  { name: 'Automotive', description: 'Bike and car maintenance accessories.', displayOrder: 20 },
  { name: 'Agriculture & Gardening', description: 'Seeds, plant fertilizers, pots, and gardening tools.', displayOrder: 21 },
  { name: 'Gaya Special Products', description: 'Famous local Gaya Tilkut, Anarsa, handicrafts, and specialties.', displayOrder: 22 },
];

const seedCategories = async () => {
  try {
    await connectDB();

    console.log('Seeding initial categories...');

    for (const item of initialCategories) {
      const slug = generateSlug(item.name);
      await Category.findOneAndUpdate(
        { slug },
        {
          name: item.name,
          slug,
          description: item.description,
          displayOrder: item.displayOrder,
          status: 'active',
          parentCategory: null,
        },
        { upsert: true, new: true }
      );
    }

    console.log('Successfully seeded 22 initial categories into MongoDB.');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding categories:', error);
    process.exit(1);
  }
};

seedCategories();
