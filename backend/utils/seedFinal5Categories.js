import Category from '../models/category.model.js';

const FINAL_5_CATEGORIES = [
  {
    name: 'Organic Vegetables',
    slug: 'organic-vegetables',
    description: 'Fresh organic vegetables harvested daily.',
    image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80',
    displayOrder: 1,
    status: 'active',
    parentCategory: null
  },
  {
    name: 'Fresh Fruits',
    slug: 'fresh-fruits',
    description: 'Handpicked seasonal and tropical fresh fruits.',
    image: 'https://images.unsplash.com/photo-1619566636858-adf3ef46400b?auto=format&fit=crop&w=800&q=80',
    displayOrder: 2,
    status: 'active',
    parentCategory: null
  },
  {
    name: 'Dairy and Authentic Sweets',
    slug: 'dairy-and-authentic-sweets',
    description: 'Fresh dairy products and traditional authentic Indian sweets.',
    image: 'https://images.unsplash.com/photo-1628088062854-d1870b4553da?auto=format&fit=crop&w=800&q=80',
    displayOrder: 3,
    status: 'active',
    parentCategory: null
  },
  {
    name: 'Organic Groceries',
    slug: 'organic-groceries',
    description: 'Unpolished pulses, grains, rice, flour, and daily pantry staples.',
    image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=800&q=80',
    displayOrder: 4,
    status: 'active',
    parentCategory: null
  },
  {
    name: 'Electrical Items',
    slug: 'electrical-items',
    description: 'LED bulbs, switches, sockets, extension boards, and electrical accessories.',
    image: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=800&q=80',
    displayOrder: 5,
    status: 'active',
    parentCategory: null
  }
];

export const seedFinal5Categories = async () => {
  try {
    console.log('📦 Seeding exactly 5 final store categories into MongoDB...');
    const resultCategories = [];

    for (const catData of FINAL_5_CATEGORIES) {
      let catDoc = await Category.findOne({ slug: catData.slug });
      if (!catDoc) {
        catDoc = await Category.findOne({ name: catData.name });
      }

      if (catDoc) {
        catDoc.name = catData.name;
        catDoc.slug = catData.slug;
        catDoc.description = catData.description;
        catDoc.image = catData.image;
        catDoc.displayOrder = catData.displayOrder;
        catDoc.status = 'active';
        catDoc.parentCategory = null;
        await catDoc.save();
      } else {
        catDoc = await Category.create(catData);
      }

      resultCategories.push({
        id: catDoc._id.toString(),
        name: catDoc.name,
        slug: catDoc.slug,
        displayOrder: catDoc.displayOrder,
        image: catDoc.image,
        status: catDoc.status
      });
    }

    console.log('✅ Successfully seeded the 5 final store categories:', resultCategories);
    return resultCategories;
  } catch (error) {
    console.error('❌ Error seeding final 5 categories:', error);
  }
};
