import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Product from '../models/product.model.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

async function convertExistingProductsToVariants() {
  try {
    const products = await Product.find({ 
      $or: [
        { variants: { $exists: false } },
        { variants: { $size: 0 } }
      ]
    });
    
    console.log(`Found ${products.length} products without variants. Converting...`);

    let updatedCount = 0;

    for (const product of products) {
      // Create a default variant from existing base info
      const unitValue = product.weight ? `${product.weight} ${product.unit}` : `1 ${product.unit}`;
      
      const defaultVariant = {
        unit: unitValue.trim(),
        price: product.price,
        discountPrice: product.discountPrice || product.price,
        stockQuantity: product.stockQuantity,
        sku: `${product.sku}-VAR1`
      };

      await Product.updateOne({ _id: product._id }, { $set: { variants: [defaultVariant] } });
      updatedCount++;
    }

    console.log(`Successfully converted ${updatedCount} products.`);
    return updatedCount;
  } catch (error) {
    console.error('Error converting products:', error);
    throw error;
  }
}

export default convertExistingProductsToVariants;
