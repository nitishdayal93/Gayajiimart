import Wishlist from '../models/wishlist.model.js';
import Product from '../models/product.model.js';

export const getWishlist = async (req, res) => {
  try {
    let wishlist = await Wishlist.findOne({ user: req.user._id }).populate({
      path: 'products',
      select: 'name slug price discountPrice images stockQuantity ratings numReviews status unit brand'
    });

    if (!wishlist) {
      wishlist = await Wishlist.create({ user: req.user._id, products: [] });
    }

    res.status(200).json({ success: true, wishlist });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const toggleWishlistItem = async (req, res) => {
  try {
    const targetProductId = req.body.productId || req.params.productId;
    if (!targetProductId) {
      return res.status(400).json({ success: false, message: 'Product ID is required' });
    }

    let wishlist = await Wishlist.findOne({ user: req.user._id });
    if (!wishlist) {
      wishlist = await Wishlist.create({ user: req.user._id, products: [] });
    }

    const index = wishlist.products.findIndex(p => p.toString() === targetProductId.toString());
    if (index > -1) {
      wishlist.products.splice(index, 1);
    } else {
      // Validate product existence
      const product = await Product.findById(targetProductId);
      if (!product) {
        return res.status(404).json({ success: false, message: 'Product not found' });
      }
      wishlist.products.push(targetProductId);
    }

    await wishlist.save();
    return getWishlist(req, res);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const addToWishlist = async (req, res) => {
  try {
    const productId = req.params.productId || req.body.productId;
    let wishlist = await Wishlist.findOne({ user: req.user._id });
    if (!wishlist) {
      wishlist = await Wishlist.create({ user: req.user._id, products: [] });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    if (!wishlist.products.some(p => p.toString() === productId.toString())) {
      wishlist.products.push(productId);
      await wishlist.save();
    }

    return getWishlist(req, res);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const removeFromWishlist = async (req, res) => {
  try {
    const productId = req.params.productId;
    let wishlist = await Wishlist.findOne({ user: req.user._id });
    if (wishlist) {
      wishlist.products = wishlist.products.filter(p => p.toString() !== productId.toString());
      await wishlist.save();
    }
    return getWishlist(req, res);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
