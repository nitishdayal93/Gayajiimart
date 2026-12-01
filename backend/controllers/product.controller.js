import Product from '../models/product.model.js';
import Category from '../models/category.model.js';
import Order from '../models/order.model.js';
import AuditLog from '../models/auditLog.model.js';
import generateSlug from '../utils/slugify.js';
import { buildProductSearchFilter, fuzzyMatchProducts } from '../utils/searchHelper.js';
import mongoose from 'mongoose';

// Public API for Customer Shopping Front
export const getProducts = async (req, res) => {
  try {
    const {
      search,
      category,
      subcategory,
      brand,
      minPrice,
      maxPrice,
      rating,
      gayaSpecial,
      isFeatured,
      isBestSeller,
      isNewArrival,
      sort,
      page = 1,
      limit = 12
    } = req.query;

    const query = { status: 'active' };

    // Smart Search (Typo-Tolerant, Phonetic, Bilingual Hindi-English & Synonym Search)
    let searchFilter = null;
    if (search && typeof search === 'string' && search.trim() !== '') {
      searchFilter = buildProductSearchFilter(search.trim());
      if (searchFilter) {
        query.$and = query.$and ? [...query.$and, searchFilter] : [searchFilter];
      }
    }

    // Category filter (supports ObjectId, slug, or category name)
    if (category && typeof category === 'string' && category.trim() !== '') {
      const trimmedCat = category.trim();
      if (mongoose.Types.ObjectId.isValid(trimmedCat)) {
        query.category = trimmedCat;
      } else {
        const normalizedSlug = trimmedCat.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
        const catObj = await Category.findOne({
          $or: [
            { slug: trimmedCat },
            { slug: normalizedSlug },
            { name: { $regex: new RegExp(`^${trimmedCat}$`, 'i') } }
          ]
        });
        if (catObj) {
          query.category = catObj._id;
        } else {
          // If category was specified but not found in DB, return empty result instead of dumping all products
          query.category = new mongoose.Types.ObjectId();
        }
      }
    }

    if (subcategory) query.subcategory = subcategory;
    if (brand) query.brand = brand;
    if (gayaSpecial === 'true') query.isGayaSpecial = true;
    if (isFeatured === 'true') query.isFeatured = true;
    if (isBestSeller === 'true' || isBestSeller === 'true') query.isBestSeller = true;
    if (isNewArrival === 'true') query.isNewArrival = true;

    if (minPrice || maxPrice) {
      const min = Number(minPrice);
      const max = Number(maxPrice);
      const priceConditions = [];

      if (!isNaN(min) && min >= 0) {
        priceConditions.push({
          $or: [
            { $and: [{ discountPrice: { $gt: 0 } }, { discountPrice: { $gte: min } }] },
            { $and: [{ $or: [{ discountPrice: 0 }, { discountPrice: null }] }, { price: { $gte: min } }] }
          ]
        });
      }

      if (!isNaN(max) && max > 0) {
        priceConditions.push({
          $or: [
            { $and: [{ discountPrice: { $gt: 0 } }, { discountPrice: { $lte: max } }] },
            { $and: [{ $or: [{ discountPrice: 0 }, { discountPrice: null }] }, { price: { $lte: max } }] }
          ]
        });
      }

      if (priceConditions.length > 0) {
        query.$and = query.$and ? [...query.$and, ...priceConditions] : priceConditions;
      }
    }

    if (rating) {
      query.ratings = { $gte: Number(rating) };
    }

    // Sort order
    let sortOptions = { createdAt: -1 };
    if (sort === 'price_low') sortOptions = { price: 1 };
    else if (sort === 'price_high') sortOptions = { price: -1 };
    else if (sort === 'popularity') sortOptions = { numReviews: -1, ratings: -1 };
    else if (sort === 'newest') sortOptions = { createdAt: -1 };

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, parseInt(limit, 10) || 12);
    const skip = (pageNum - 1) * limitNum;

    let total = await Product.countDocuments(query);
    let products = await Product.find(query)
      .populate('category', 'name slug')
      .sort(sortOptions)
      .skip(skip)
      .limit(limitNum)
      .lean();

    // Typo-tolerant fuzzy fallback if query returned 0 products
    if (search && total === 0) {
      const fallbackQuery = { status: 'active' };
      if (query.category) fallbackQuery.category = query.category;
      if (query.$and) {
        const nonSearchConditions = query.$and.filter((cond) => cond !== searchFilter);
        if (nonSearchConditions.length > 0) {
          fallbackQuery.$and = nonSearchConditions;
        }
      }

      const candidates = await Product.find(fallbackQuery)
        .populate('category', 'name slug')
        .lean();

      const fuzzyMatched = fuzzyMatchProducts(candidates, search);
      if (fuzzyMatched.length > 0) {
        total = fuzzyMatched.length;
        products = fuzzyMatched.slice(skip, skip + limitNum);
      }
    }

    res.status(200).json({
      success: true,
      count: products.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum) || 1,
      products
    });
  } catch (error) {
    console.error('getProducts Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getProductByIdOrSlug = async (req, res) => {
  try {
    const { idOrSlug } = req.params;
    let product;

    // Check by slug first
    product = await Product.findOne({ slug: idOrSlug }).populate('category', 'name slug subcategories');

    // If not found by slug and idOrSlug is a valid MongoDB ObjectId, check by _id
    if (!product && mongoose.Types.ObjectId.isValid(idOrSlug)) {
      product = await Product.findById(idOrSlug).populate('category', 'name slug subcategories');
    }

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    // Safely find related products in same category if category exists
    let relatedProducts = [];
    const categoryId = product.category?._id || product.category;
    if (categoryId) {
      relatedProducts = await Product.find({
        category: categoryId,
        _id: { $ne: product._id },
        status: 'active'
      }).limit(4).lean();
    }

    return res.status(200).json({
      success: true,
      product,
      relatedProducts
    });
  } catch (error) {
    console.error('getProductByIdOrSlug error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getGayaSpecials = async (req, res) => {
  try {
    const products = await Product.find({ isGayaSpecial: true, status: 'active' })
      .populate('category', 'name slug')
      .limit(8)
      .lean();
    res.status(200).json({ success: true, count: products.length, products });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// ADMIN PRODUCT MANAGEMENT CONTROLLERS
// ==========================================

export const getAllProductsAdmin = async (req, res) => {
  try {
    const {
      search,
      category,
      subcategory,
      status,
      stockStatus,
      flag,
      sort = 'newest',
      page = 1,
      limit = 20
    } = req.query;

    const query = {};

    // Smart Search (Typo-Tolerant, Phonetic, Bilingual Hindi-English & Synonym Search)
    let searchFilter = null;
    if (search && typeof search === 'string' && search.trim() !== '') {
      searchFilter = buildProductSearchFilter(search.trim());
      if (searchFilter) {
        query.$and = query.$and ? [...query.$and, searchFilter] : [searchFilter];
      }
    }

    // Category & Subcategory
    if (category && category !== 'all') {
      if (mongoose.Types.ObjectId.isValid(category)) {
        query.category = category;
      }
    }
    if (subcategory && subcategory !== 'all') {
      query.subcategory = subcategory;
    }

    // Status filter (active / inactive)
    if (status && status !== 'all') {
      query.status = status;
    }

    // Stock Status filter (inStock, lowStock, outOfStock)
    if (stockStatus && stockStatus !== 'all') {
      if (stockStatus === 'outOfStock') {
        query.stockQuantity = 0;
      } else if (stockStatus === 'lowStock') {
        query.stockQuantity = { $gt: 0, $lte: 5 };
      } else if (stockStatus === 'inStock') {
        query.stockQuantity = { $gt: 5 };
      }
    }

    // Flags filter
    if (flag === 'gayaSpecial') query.isGayaSpecial = true;
    else if (flag === 'featured') query.isFeatured = true;
    else if (flag === 'bestSeller') query.isBestSeller = true;
    else if (flag === 'newArrival') query.isNewArrival = true;

    // Sorting
    let sortOptions = { createdAt: -1 };
    if (sort === 'oldest') sortOptions = { createdAt: 1 };
    else if (sort === 'price_low') sortOptions = { price: 1 };
    else if (sort === 'price_high') sortOptions = { price: -1 };
    else if (sort === 'name_asc') sortOptions = { name: 1 };
    else if (sort === 'name_desc') sortOptions = { name: -1 };
    else if (sort === 'stock_low') sortOptions = { stockQuantity: 1 };

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, parseInt(limit, 10) || 20);
    const skip = (pageNum - 1) * limitNum;

    let total = await Product.countDocuments(query);
    let products = await Product.find(query)
      .populate('category', 'name slug')
      .sort(sortOptions)
      .skip(skip)
      .limit(limitNum)
      .lean();

    // Typo-tolerant fuzzy fallback if query returned 0 products
    if (search && total === 0) {
      const fallbackQuery = { status: 'active' };
      if (query.category) fallbackQuery.category = query.category;
      if (query.$and) {
        const nonSearchConditions = query.$and.filter((cond) => cond !== searchFilter);
        if (nonSearchConditions.length > 0) {
          fallbackQuery.$and = nonSearchConditions;
        }
      }

      const candidates = await Product.find(fallbackQuery)
        .populate('category', 'name slug')
        .lean();

      const fuzzyMatched = fuzzyMatchProducts(candidates, search);
      if (fuzzyMatched.length > 0) {
        total = fuzzyMatched.length;
        products = fuzzyMatched.slice(skip, skip + limitNum);
      }
    }

    // Calculate Summary stats for summary cards
    const totalProducts = await Product.countDocuments({});
    const activeProducts = await Product.countDocuments({ status: 'active' });
    const inactiveProducts = await Product.countDocuments({ status: 'inactive' });
    const outOfStockProducts = await Product.countDocuments({ stockQuantity: 0 });
    const lowStockProductsCount = await Product.countDocuments({ stockQuantity: { $gt: 0, $lte: 5 } });

    res.status(200).json({
      success: true,
      count: products.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum) || 1,
      products,
      summary: {
        totalProducts,
        activeProducts,
        inactiveProducts,
        outOfStockProducts,
        lowStockProductsCount
      }
    });
  } catch (error) {
    console.error('getAllProductsAdmin Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const sanitizeAndValidateVariants = (variants, baseSku = '') => {
  if (!Array.isArray(variants)) return [];
  return variants.map((v, idx) => {
    const vPrice = Math.max(0, Number(v.price) || 0);
    const vDiscountPrice = v.discountPrice !== undefined && v.discountPrice !== null && v.discountPrice !== ''
      ? Math.max(0, Number(v.discountPrice))
      : 0;
    const vDiscountPercent = vPrice > 0 && vDiscountPrice > 0
      ? Math.round(((vPrice - vDiscountPrice) / vPrice) * 100)
      : 0;
    const vStock = Math.max(0, Number(v.stockQuantity) || 0);
    const vStatus = v.status === 'inactive' || v.isActive === false ? 'inactive' : 'active';
    const vIsActive = vStatus === 'active';
    const vSku = v.sku && String(v.sku).trim() !== ''
      ? String(v.sku).trim().toUpperCase()
      : (baseSku ? `${baseSku}-VAR${idx + 1}` : '');

    return {
      ...(v._id ? { _id: v._id } : {}),
      unit: v.unit ? String(v.unit).trim() : 'piece',
      label: v.label ? String(v.label).trim() : (v.unit ? String(v.unit).trim() : ''),
      weight: v.weight ? String(v.weight).trim() : '',
      price: vPrice,
      discountPrice: vDiscountPrice,
      discountPercent: vDiscountPercent,
      stockQuantity: vStock,
      sku: vSku,
      status: vStatus,
      isActive: vIsActive
    };
  });
};

export const createProduct = async (req, res) => {
  try {
    const {
      name,
      sku,
      category,
      subcategory,
      brand,
      description,
      shortDescription,
      price,
      discountPrice,
      taxGst,
      stockQuantity,
      lowStockThreshold,
      unit,
      weight,
      images,
      status,
      isFeatured,
      isBestSeller,
      isNewArrival,
      isGayaSpecial,
      variants
    } = req.body;

    // Validation
    if (!name || name.trim() === '') {
      return res.status(400).json({ success: false, message: 'Product name is required' });
    }
    // Auto-generate clean unique SKU if not provided
    const cleanSku = (sku && sku.trim() !== '')
      ? sku.trim().toUpperCase()
      : `GJM-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

    if (!category) {
      return res.status(400).json({ success: false, message: 'Category is required' });
    }
    if (!description || description.trim() === '') {
      return res.status(400).json({ success: false, message: 'Product description is required' });
    }
    if (price === undefined || price === null || Number(price) < 0) {
      return res.status(400).json({ success: false, message: 'Valid MRP price is required' });
    }

    const mrpPrice = Number(price);
    const sellingPrice = discountPrice !== undefined && discountPrice !== '' && discountPrice !== null ? Number(discountPrice) : mrpPrice;

    if (sellingPrice > mrpPrice) {
      return res.status(400).json({ success: false, message: 'Selling price (discount price) cannot be greater than MRP price' });
    }

    // SKU Uniqueness check
    const existingSku = await Product.findOne({ sku: cleanSku });
    if (existingSku) {
      return res.status(409).json({ success: false, message: `This SKU (${cleanSku}) is already in use by another product.` });
    }

    // Slug generation and uniqueness check
    let cleanSlug = generateSlug(name);
    const existingSlug = await Product.findOne({ slug: cleanSlug });
    if (existingSlug) {
      cleanSlug = `${cleanSlug}-${Math.floor(1000 + Math.random() * 9000)}`;
    }

    // Discount percentage
    const discountPercent = mrpPrice > 0 ? Math.round(((mrpPrice - sellingPrice) / mrpPrice) * 100) : 0;

    // Images fallback array
    const imageList = Array.isArray(images) && images.length > 0 ? images : [
      'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=80'
    ];

    const sanitizedVariants = sanitizeAndValidateVariants(variants, cleanSku);
    const computedStock = sanitizedVariants.length > 0
      ? sanitizedVariants.reduce((sum, v) => sum + v.stockQuantity, 0)
      : (stockQuantity !== undefined ? Number(stockQuantity) : 10);

    const product = await Product.create({
      name: name.trim(),
      slug: cleanSlug,
      sku: cleanSku,
      category,
      subcategory: subcategory ? subcategory.trim() : '',
      brand: brand ? brand.trim() : 'Gaya Jii Mart',
      description: description.trim(),
      shortDescription: shortDescription ? shortDescription.trim() : '',
      price: mrpPrice,
      discountPrice: sellingPrice,
      discountPercent,
      taxGst: taxGst ? Number(taxGst) : 0,
      stockQuantity: computedStock,
      lowStockThreshold: lowStockThreshold !== undefined ? Number(lowStockThreshold) : 5,
      unit: unit ? unit.trim() : 'piece',
      weight: weight ? weight.trim() : '',
      images: imageList,
      status: status || 'active',
      isFeatured: Boolean(isFeatured),
      isBestSeller: Boolean(isBestSeller),
      isNewArrival: Boolean(isNewArrival),
      isGayaSpecial: Boolean(isGayaSpecial),
      variants: sanitizedVariants
    });

    // Record Audit Log if req.user exists
    if (req.user) {
      await AuditLog.create({
        admin: req.user._id,
        adminEmail: req.user.email,
        action: 'CREATED_PRODUCT',
        module: 'PRODUCT_MANAGEMENT',
        details: `Created product "${product.name}" (SKU: ${product.sku})`
      });
    }

    res.status(201).json({ success: true, message: 'Product created successfully', product });
  } catch (error) {
    console.error('createProduct Error:', error);
    res.status(400).json({ success: false, message: error.message || 'Error creating product' });
  }
};

export const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const existingProduct = await Product.findById(id);
    if (!existingProduct) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const {
      name,
      sku,
      category,
      subcategory,
      brand,
      description,
      shortDescription,
      price,
      discountPrice,
      taxGst,
      stockQuantity,
      lowStockThreshold,
      unit,
      weight,
      images,
      status,
      isFeatured,
      isBestSeller,
      isNewArrival,
      isGayaSpecial,
      variants
    } = req.body;

    const updates = {};

    if (name && name.trim() !== '') {
      updates.name = name.trim();
    }

    if (sku && sku.trim() !== '') {
      const cleanSku = sku.trim().toUpperCase();
      if (cleanSku !== existingProduct.sku) {
        const skuCheck = await Product.findOne({ sku: cleanSku, _id: { $ne: id } });
        if (skuCheck) {
          return res.status(409).json({ success: false, message: `This SKU (${cleanSku}) is already used by another product.` });
        }
        updates.sku = cleanSku;
      }
    }

    if (category) updates.category = category;
    if (subcategory !== undefined) updates.subcategory = subcategory.trim();
    if (brand !== undefined) updates.brand = brand.trim();
    if (description !== undefined) updates.description = description.trim();
    if (shortDescription !== undefined) updates.shortDescription = shortDescription.trim();

    const mrpPrice = price !== undefined ? Number(price) : existingProduct.price;
    const sellingPrice = discountPrice !== undefined && discountPrice !== '' && discountPrice !== null
      ? Number(discountPrice)
      : (discountPrice === '' ? mrpPrice : existingProduct.discountPrice);

    if (sellingPrice > mrpPrice) {
      return res.status(400).json({ success: false, message: 'Selling price cannot be greater than MRP price' });
    }

    updates.price = mrpPrice;
    updates.discountPrice = sellingPrice;
    updates.discountPercent = mrpPrice > 0 ? Math.round(((mrpPrice - sellingPrice) / mrpPrice) * 100) : 0;

    if (taxGst !== undefined) updates.taxGst = Number(taxGst);
    if (stockQuantity !== undefined) updates.stockQuantity = Number(stockQuantity);
    if (lowStockThreshold !== undefined) updates.lowStockThreshold = Number(lowStockThreshold);
    if (unit !== undefined) updates.unit = unit.trim();
    if (weight !== undefined) updates.weight = weight.trim();
    if (images !== undefined) updates.images = Array.isArray(images) && images.length > 0 ? images : existingProduct.images;
    if (status !== undefined) updates.status = status;
    if (isFeatured !== undefined) updates.isFeatured = Boolean(isFeatured);
    if (isBestSeller !== undefined) updates.isBestSeller = Boolean(isBestSeller);
    if (isNewArrival !== undefined) updates.isNewArrival = Boolean(isNewArrival);
    if (isGayaSpecial !== undefined) updates.isGayaSpecial = Boolean(isGayaSpecial);
    if (variants !== undefined) {
      const sanitizedVariants = sanitizeAndValidateVariants(variants, cleanSku || existingProduct.sku);
      updates.variants = sanitizedVariants;
      if (sanitizedVariants.length > 0) {
        updates.stockQuantity = sanitizedVariants.reduce((sum, v) => sum + v.stockQuantity, 0);
      }
    }

    const updatedProduct = await Product.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true
    }).populate('category', 'name slug');

    if (req.user) {
      await AuditLog.create({
        admin: req.user._id,
        adminEmail: req.user.email,
        action: 'UPDATED_PRODUCT',
        module: 'PRODUCT_MANAGEMENT',
        details: `Updated product "${updatedProduct.name}" (SKU: ${updatedProduct.sku})`
      });
    }

    res.status(200).json({ success: true, message: 'Product updated successfully', product: updatedProduct });
  } catch (error) {
    console.error('updateProduct Error:', error);
    res.status(400).json({ success: false, message: error.message || 'Error updating product' });
  }
};

export const toggleProductStatusAdmin = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

    product.status = product.status === 'active' ? 'inactive' : 'active';
    await product.save();

    if (req.user) {
      await AuditLog.create({
        admin: req.user._id,
        adminEmail: req.user.email,
        action: 'TOGGLED_PRODUCT_STATUS',
        module: 'PRODUCT_MANAGEMENT',
        details: `Product "${product.name}" status changed to ${product.status}`
      });
    }

    res.status(200).json({
      success: true,
      message: `Product status updated to ${product.status}`,
      product
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await Product.findById(id);
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

    // Check if product is referenced in customer orders
    const orderCount = await Order.countDocuments({ 'items.product': id });

    if (orderCount > 0) {
      // Deactivate instead of hard delete to preserve order history
      product.status = 'inactive';
      await product.save();

      if (req.user) {
        await AuditLog.create({
          admin: req.user._id,
          adminEmail: req.user.email,
          action: 'DEACTIVATED_PRODUCT_ORDER_SAFE',
          module: 'PRODUCT_MANAGEMENT',
          details: `Product "${product.name}" deactivated (referenced by ${orderCount} orders)`
        });
      }

      return res.status(200).json({
        success: true,
        message: `Product is referenced in ${orderCount} orders. Status set to Inactive to preserve customer order history.`,
        isDeactivated: true
      });
    }

    // If not referenced in orders, delete permanently
    await Product.findByIdAndDelete(id);

    if (req.user) {
      await AuditLog.create({
        admin: req.user._id,
        adminEmail: req.user.email,
        action: 'DELETED_PRODUCT',
        module: 'PRODUCT_MANAGEMENT',
        details: `Deleted product "${product.name}" (SKU: ${product.sku})`
      });
    }

    res.status(200).json({ success: true, message: 'Product deleted permanently' });
  } catch (error) {
    console.error('deleteProduct Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};
