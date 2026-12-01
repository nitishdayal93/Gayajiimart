import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Product from '../models/product.model.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const CATEGORY_ID = '6aaef65bd94f34c6c3ed31c9'; // Organic Vegetables

const products = [
  { name: 'Potato (Aloo)', price: 45, oldPrice: 60, image: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?q=80&w=600' },
  { name: 'Onion (Pyaz)', price: 55, oldPrice: 75, image: 'https://images.unsplash.com/photo-1518977956812-cd3dbadaaf31?q=80&w=600' },
  { name: 'Tomato (Tamatar)', price: 65, oldPrice: 85, image: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?q=80&w=600' },
  { name: 'Garlic (Lahsun)', price: 250, oldPrice: 300, image: 'https://images.unsplash.com/photo-1540148426946-880629c42cba?q=80&w=600' },
  { name: 'Ginger (Adrak)', price: 180, oldPrice: 220, image: 'https://images.unsplash.com/photo-1615485925600-97237c4fc1ec?q=80&w=600' },
  { name: 'Green Chilli (Hari Mirch)', price: 80, oldPrice: 100, image: 'https://images.unsplash.com/photo-1552093556-917c2a71bfb5?q=80&w=600' },
  { name: 'Lemon (Nimbu)', price: 120, oldPrice: 150, image: 'https://images.unsplash.com/photo-1587496678229-4d693f9de272?q=80&w=600' },
  { name: 'Coriander Leaves (Dhaniya)', price: 60, oldPrice: 80, image: 'https://images.unsplash.com/photo-1614742460594-55fce709d73d?q=80&w=600' },
  { name: 'Mint Leaves (Pudina)', price: 50, oldPrice: 70, image: 'https://images.unsplash.com/photo-1600857544200-b2f666a9a2ec?q=80&w=600' },
  { name: 'Cucumber (Kheera)', price: 50, oldPrice: 65, image: 'https://images.unsplash.com/photo-1604977042946-1eecc30f269e?q=80&w=600' },
  { name: 'Carrot (Gajar)', price: 70, oldPrice: 90, image: 'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?q=80&w=600' },
  { name: 'Radish (Mooli)', price: 40, oldPrice: 55, image: 'https://images.unsplash.com/photo-1590868309235-ea34bed7bd7f?q=80&w=600' },
  { name: 'Beetroot (Chukandar)', price: 60, oldPrice: 80, image: 'https://images.unsplash.com/photo-1572889242947-0744fb813eb9?q=80&w=600' },
  { name: 'Turnip (Shalgam)', price: 45, oldPrice: 60, image: 'https://images.unsplash.com/photo-1629851722886-d2fb491325d7?q=80&w=600' },
  { name: 'Sweet Potato (Shakarkandi)', price: 65, oldPrice: 85, image: 'https://images.unsplash.com/photo-1596556108169-1c97a513eb2f?q=80&w=600' },
  { name: 'Cauliflower (Phool Gobi)', price: 75, oldPrice: 100, image: 'https://images.unsplash.com/photo-1568584711075-3d021a7c3ca3?q=80&w=600' },
  { name: 'Cabbage (Patta Gobi)', price: 50, oldPrice: 70, image: 'https://images.unsplash.com/photo-1558148818-4a55dc7dc5c1?q=80&w=600' },
  { name: 'Broccoli (Hari Gobi)', price: 150, oldPrice: 200, image: 'https://images.unsplash.com/photo-1459411621453-7b03977f4bfc?q=80&w=600' },
  { name: 'Capsicum Green (Shimla Mirch)', price: 80, oldPrice: 100, image: 'https://images.unsplash.com/photo-1591506509939-f9c40212f43d?q=80&w=600' },
  { name: 'Capsicum Red/Yellow', price: 180, oldPrice: 240, image: 'https://images.unsplash.com/photo-1587825225134-2e697843e990?q=80&w=600' },
  { name: 'Lady Finger (Bhindi)', price: 60, oldPrice: 80, image: 'https://images.unsplash.com/photo-1616781446059-e9eb7b30c90c?q=80&w=600' },
  { name: 'Bitter Gourd (Karela)', price: 70, oldPrice: 90, image: 'https://images.unsplash.com/photo-1601340578637-25e1a3bc8dc3?q=80&w=600' },
  { name: 'Bottle Gourd (Lauki)', price: 40, oldPrice: 55, image: 'https://images.unsplash.com/photo-1579213564917-742918809e5a?q=80&w=600' },
  { name: 'Ridge Gourd (Torai)', price: 50, oldPrice: 70, image: 'https://images.unsplash.com/photo-1589139265147-9755abfc495f?q=80&w=600' },
  { name: 'Sponge Gourd (Nenua)', price: 45, oldPrice: 65, image: 'https://images.unsplash.com/photo-1623910385966-8a7be83a54d6?q=80&w=600' },
  { name: 'Pointed Gourd (Parwal)', price: 80, oldPrice: 110, image: 'https://images.unsplash.com/photo-1592658880093-6c8466b0ef21?q=80&w=600' },
  { name: 'Ash Gourd (Petha)', price: 35, oldPrice: 50, image: 'https://images.unsplash.com/photo-1634839843653-3883a8f7c9e0?q=80&w=600' },
  { name: 'Pumpkin (Kaddu)', price: 30, oldPrice: 45, image: 'https://images.unsplash.com/photo-1509622905156-621598b03043?q=80&w=600' },
  { name: 'Brinjal / Eggplant (Baingan)', price: 50, oldPrice: 70, image: 'https://images.unsplash.com/photo-1582236290097-90ffaf6d066b?q=80&w=600' },
  { name: 'French Beans', price: 90, oldPrice: 120, image: 'https://images.unsplash.com/photo-1589110769399-6fdf39644ba3?q=80&w=600' },
  { name: 'Cluster Beans (Gawar Phali)', price: 70, oldPrice: 90, image: 'https://images.unsplash.com/photo-1595861142277-3e9a263baea1?q=80&w=600' },
  { name: 'Broad Beans (Sem Phali)', price: 65, oldPrice: 85, image: 'https://images.unsplash.com/photo-1631525979505-04e4a78e72ef?q=80&w=600' },
  { name: 'Green Peas (Matar)', price: 120, oldPrice: 160, image: 'https://images.unsplash.com/photo-1593798991218-19e99292864b?q=80&w=600' },
  { name: 'Spinach (Palak)', price: 40, oldPrice: 55, image: 'https://images.unsplash.com/photo-1576045057995-568f588f82fb?q=80&w=600' },
  { name: 'Fenugreek Leaves (Methi)', price: 45, oldPrice: 60, image: 'https://images.unsplash.com/photo-1588661640989-9bdad1f181f0?q=80&w=600' },
  { name: 'Mustard Leaves (Sarson)', price: 50, oldPrice: 65, image: 'https://images.unsplash.com/photo-1601007775988-51829e2f4f2e?q=80&w=600' },
  { name: 'Amaranth Leaves (Chaulai)', price: 40, oldPrice: 55, image: 'https://images.unsplash.com/photo-1614742398553-9d18b32ba3b5?q=80&w=600' },
  { name: 'Spring Onion (Hara Pyaz)', price: 55, oldPrice: 75, image: 'https://images.unsplash.com/photo-1589010469038-04b7b15d0cc4?q=80&w=600' },
  { name: 'Mushroom (Dhingri)', price: 160, oldPrice: 200, image: 'https://images.unsplash.com/photo-1511993226957-cd166aba52d8?q=80&w=600' },
  { name: 'Sweet Corn (Bhutta)', price: 40, oldPrice: 60, image: 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?q=80&w=600' },
  { name: 'Baby Corn', price: 120, oldPrice: 150, image: 'https://images.unsplash.com/photo-1599863456885-fb40f3547dc2?q=80&w=600' },
  { name: 'Raw Banana (Kaccha Kela)', price: 45, oldPrice: 65, image: 'https://images.unsplash.com/photo-1571501478200-b5b4a6bc9f08?q=80&w=600' },
  { name: 'Raw Papaya (Kaccha Papita)', price: 40, oldPrice: 60, image: 'https://images.unsplash.com/photo-1517282009859-f000ec3b26fe?q=80&w=600' },
  { name: 'Banana Flower (Kele ka Phool)', price: 60, oldPrice: 85, image: 'https://images.unsplash.com/photo-1553880562-11a5b822d6eb?q=80&w=600' },
  { name: 'Drumstick (Moringa / Sahjan)', price: 90, oldPrice: 120, image: 'https://images.unsplash.com/photo-1611082697855-081469e380fb?q=80&w=600' }
];

function generateSlug(name) {
  return name.toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

async function seedVegetables() {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('MongoDB Connected');
    
    let addedCount = 0;
    
    for (const item of products) {
      const slug = generateSlug(item.name);
      
      const existingProduct = await Product.findOne({
        $or: [{ slug }, { name: item.name }]
      });
      
      if (existingProduct) {
        console.log(`Product already exists: ${item.name}`);
        continue;
      }
      
      // Generate a unique SKU
      const sku = `VEG-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
      
      const newProduct = new Product({
        name: item.name,
        slug: slug,
        sku: sku,
        description: `Fresh, high-quality organic ${item.name}. Sourced directly from farms to ensure maximum freshness and nutritional value. Ideal for your everyday cooking.`,
        price: item.price,
        oldPrice: item.oldPrice,
        stock: 50, // default stock
        image: item.image,
        images: [item.image],
        category: CATEGORY_ID,
        rating: 0,
        numReviews: 0,
        isFeatured: false,
        isActive: true
      });
      
      await newProduct.save();
      console.log(`Added product: ${item.name}`);
      addedCount++;
    }
    
    console.log(`Finished adding ${addedCount} products.`);
    return addedCount;
  } catch (error) {
    console.error('Error seeding vegetables:', error);
    throw error;
  }
}

export default seedVegetables;
