import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Product from '../models/product.model.js';
import Category from '../models/category.model.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

async function seedVariants() {
  try {
    const category = await Category.findOne({ name: 'Organic Vegetables' });
    if (!category) throw new Error('Category not found');

    const onion = new Product({
      name: 'Onion (Test Variants)',
      slug: 'onion-test-variants-' + Date.now(),
      sku: 'ONION-VAR-001',
      description: 'Test onion with variants',
      price: 35,
      stockQuantity: 100,
      image: 'https://images.unsplash.com/photo-1518977956812-cd3dbadaaf31',
      images: ['https://images.unsplash.com/photo-1518977956812-cd3dbadaaf31'],
      category: category._id,
      unit: 'piece',
      variants: [
        {
          unit: '1 kg',
          price: 69,
          discountPrice: 65,
          stockQuantity: 50,
          sku: 'ONION-VAR-1KG'
        },
        {
          unit: '2 kg',
          price: 137,
          discountPrice: 125,
          stockQuantity: 30,
          sku: 'ONION-VAR-2KG'
        },
        {
          unit: '5 kg',
          price: 340,
          discountPrice: 300,
          stockQuantity: 10,
          sku: 'ONION-VAR-5KG'
        }
      ]
    });

    await onion.save();
    console.log('Successfully seeded Onion with variants');
    return true;
  } catch (error) {
    console.error('Error seeding variants:', error);
    throw error;
  }
}

export default seedVariants;
