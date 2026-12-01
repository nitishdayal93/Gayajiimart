import Product from '../models/product.model.js';
import StockMovement from '../models/stockMovement.model.js';
import AuditLog from '../models/auditLog.model.js';
import mongoose from 'mongoose';

export const getInventory = async (req, res) => {
  try {
    const {
      search,
      category,
      status,
      stockStatus,
      sort = 'newest_updated',
      page = 1,
      limit = 20
    } = req.query;

    const query = {};

    // Search filter across name, SKU, brand, slug
    if (search && search.trim() !== '') {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [
        { name: regex },
        { sku: regex },
        { brand: regex },
        { slug: regex }
      ];
    }

    // Category filter
    if (category && category !== 'all') {
      if (mongoose.Types.ObjectId.isValid(category)) {
        query.category = category;
      }
    }

    // Product Status filter (active / inactive)
    if (status && status !== 'all') {
      query.status = status;
    }

    // Stock Status filter (inStock, lowStock, outOfStock)
    if (stockStatus && stockStatus !== 'all') {
      if (stockStatus === 'outOfStock') {
        query.stockQuantity = 0;
      } else if (stockStatus === 'lowStock') {
        // Stock is greater than 0 and less than or equal to 5 (or lowStockThreshold)
        query.stockQuantity = { $gt: 0, $lte: 5 };
      } else if (stockStatus === 'inStock') {
        query.stockQuantity = { $gt: 5 };
      }
    }

    // Sorting
    let sortOptions = { updatedAt: -1 };
    if (sort === 'oldest_updated') sortOptions = { updatedAt: 1 };
    else if (sort === 'stock_low') sortOptions = { stockQuantity: 1 };
    else if (sort === 'stock_high') sortOptions = { stockQuantity: -1 };
    else if (sort === 'name_asc') sortOptions = { name: 1 };
    else if (sort === 'name_desc') sortOptions = { name: -1 };

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, parseInt(limit, 10) || 20);
    const skip = (pageNum - 1) * limitNum;

    const total = await Product.countDocuments(query);
    const products = await Product.find(query)
      .populate('category', 'name slug')
      .sort(sortOptions)
      .skip(skip)
      .limit(limitNum);

    // Summary calculations directly from MongoDB
    const totalProducts = await Product.countDocuments({});
    const outOfStockCount = await Product.countDocuments({ stockQuantity: 0 });
    const lowStockCount = await Product.countDocuments({ stockQuantity: { $gt: 0, $lte: 5 } });
    const inStockCount = await Product.countDocuments({ stockQuantity: { $gt: 5 } });

    res.status(200).json({
      success: true,
      count: products.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum) || 1,
      products,
      summary: {
        totalProducts,
        inStockCount,
        lowStockCount,
        outOfStockCount
      }
    });
  } catch (error) {
    console.error('getInventory Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateStock = async (req, res) => {
  try {
    const { productId } = req.params;
    const { type = 'stock_in', quantity, newStock: customNewStock, reason = '', variantId } = req.body;

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ success: false, message: 'Invalid Product ID' });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    let targetVariant = null;
    let previousStock = product.stockQuantity;
    let nameSnapshot = product.name;
    let skuSnapshot = product.sku;

    if (variantId && product.variants && product.variants.length > 0) {
      targetVariant = product.variants.id(variantId);
      if (!targetVariant) {
        return res.status(404).json({ success: false, message: 'Variant not found on product' });
      }
      previousStock = targetVariant.stockQuantity;
      nameSnapshot = `${product.name} (${targetVariant.unit})`;
      skuSnapshot = targetVariant.sku || product.sku;
    }

    let targetNewStock = previousStock;

    if (type === 'adjustment') {
      if (customNewStock === undefined || customNewStock === null || isNaN(Number(customNewStock))) {
        return res.status(400).json({ success: false, message: 'Please provide valid new stock value for adjustment' });
      }
      targetNewStock = Number(customNewStock);
    } else if (type === 'stock_in') {
      const qtyNum = Math.abs(Number(quantity));
      if (isNaN(qtyNum) || qtyNum <= 0) {
        return res.status(400).json({ success: false, message: 'Please provide valid positive quantity for Stock In' });
      }
      targetNewStock = previousStock + qtyNum;
    } else if (type === 'stock_out') {
      const qtyNum = Math.abs(Number(quantity));
      if (isNaN(qtyNum) || qtyNum <= 0) {
        return res.status(400).json({ success: false, message: 'Please provide valid positive quantity for Stock Out' });
      }
      targetNewStock = previousStock - qtyNum;
    } else {
      return res.status(400).json({ success: false, message: 'Invalid adjustment type. Use stock_in, stock_out, or adjustment' });
    }

    // Negative Stock Protection
    if (targetNewStock < 0) {
      return res.status(400).json({
        success: false,
        message: `Insufficient stock for this adjustment. Current stock is ${previousStock}, resulting stock cannot be negative (${targetNewStock}).`
      });
    }

    // Update Product Stock in MongoDB
    if (targetVariant) {
      targetVariant.stockQuantity = targetNewStock;
      product.stockQuantity = product.variants.reduce((sum, v) => sum + (Number(v.stockQuantity) || 0), 0);
    } else {
      product.stockQuantity = targetNewStock;
    }
    await product.save();

    // Create Stock Movement Record
    const movementQty = Math.abs(targetNewStock - previousStock);
    const stockMovement = await StockMovement.create({
      product: product._id,
      variant: targetVariant ? targetVariant._id : null,
      productNameSnapshot: nameSnapshot,
      skuSnapshot: skuSnapshot,
      type,
      quantity: movementQty,
      previousStock,
      newStock: targetNewStock,
      reason: reason ? reason.trim() : (type === 'stock_in' ? 'Stock addition' : type === 'stock_out' ? 'Stock reduction' : 'Manual stock adjustment'),
      performedBy: req.user._id,
      performedByName: req.user.name || 'Admin User',
      performedByEmail: req.user.email || ''
    });

    // Record Audit Log
    if (req.user) {
      await AuditLog.create({
        admin: req.user._id,
        adminEmail: req.user.email,
        action: `INVENTORY_${type.toUpperCase()}`,
        module: 'INVENTORY_MANAGEMENT',
        details: `Updated stock for "${nameSnapshot}" (SKU: ${skuSnapshot}) from ${previousStock} to ${targetNewStock} (${type}). Reason: ${reason || 'N/A'}`
      });
    }

    res.status(200).json({
      success: true,
      message: `Stock updated successfully from ${previousStock} to ${targetNewStock}`,
      product,
      stockMovement
    });
  } catch (error) {
    console.error('updateStock Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getStockHistory = async (req, res) => {
  try {
    const { product, variant, orderId, type, search, page = 1, limit = 20 } = req.query;
    const query = {};

    if (product && mongoose.Types.ObjectId.isValid(product)) {
      query.product = product;
    }

    if (variant && mongoose.Types.ObjectId.isValid(variant)) {
      query.variant = variant;
    }

    if (orderId && orderId.trim() !== '') {
      query.orderId = orderId.trim();
    }

    if (type && type !== 'all') {
      query.type = type;
    }

    if (search && search.trim() !== '') {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [
        { productNameSnapshot: regex },
        { skuSnapshot: regex },
        { reason: regex },
        { performedByName: regex },
        { orderId: regex }
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, parseInt(limit, 10) || 20);
    const skip = (pageNum - 1) * limitNum;

    const total = await StockMovement.countDocuments(query);
    const movements = await StockMovement.find(query)
      .populate('performedBy', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    res.status(200).json({
      success: true,
      count: movements.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum) || 1,
      movements
    });
  } catch (error) {
    console.error('getStockHistory Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};
