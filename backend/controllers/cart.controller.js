import Cart from '../models/cart.model.js';
import Product from '../models/product.model.js';
import Coupon from '../models/coupon.model.js';
import { validateAndCalculateCoupon } from '../services/coupon.service.js';

export const getCart = async (req, res) => {
  try {
    let cart = await Cart.findOne({ user: req.user._id }).populate({
      path: 'items.product',
      select: 'name slug price discountPrice images stockQuantity status unit category variants'
    });

    if (!cart) {
      cart = await Cart.create({ user: req.user._id, items: [] });
    }

    // Filter out inactive or deleted products and inactive variants
    const originalItemsCount = cart.items.length;
    cart.items = cart.items.filter(item => {
      if (!item.product || item.product.status !== 'active') return false;
      if (item.variant && item.product.variants && item.product.variants.length > 0) {
        const variantObj = item.product.variants.id(item.variant);
        if (!variantObj || variantObj.status === 'inactive' || variantObj.isActive === false) {
          return false;
        }
      }
      return true;
    });
    let hasChanges = originalItemsCount !== cart.items.length;

    // Recalculate totals
    let itemsTotal = 0;
    cart.items.forEach(item => {
      let effectivePrice = item.product.discountPrice > 0 ? item.product.discountPrice : item.product.price;
      if (item.variant && item.product.variants && item.product.variants.length > 0) {
        const variantObj = item.product.variants.id(item.variant);
        if (variantObj) {
          effectivePrice = variantObj.discountPrice > 0 ? variantObj.discountPrice : variantObj.price;
        }
      }
      itemsTotal += effectivePrice * item.quantity;
    });

    // Check coupon if applied
    let discount = 0;
    if (cart.couponCode) {
      const result = await validateAndCalculateCoupon({
        code: cart.couponCode,
        userId: req.user._id,
        cartItems: cart.items
      });

      if (result.valid) {
        discount = result.discountAmount;
      } else {
        cart.couponCode = '';
        cart.discountAmount = 0;
        hasChanges = true;
      }
    }

    const newTotalAmount = Math.max(0, itemsTotal - discount);

    if (hasChanges || cart.discountAmount !== discount || cart.totalAmount !== newTotalAmount) {
      cart.discountAmount = discount;
      cart.totalAmount = newTotalAmount;
      await cart.save();
    }

    res.status(200).json({ success: true, cart });
  } catch (error) {
    console.error('getCart Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const addToCart = async (req, res) => {
  try {
    const { productId, quantity = 1, variantId } = req.body;
    const product = await Product.findById(productId);

    if (!product || product.status !== 'active') {
      return res.status(404).json({ success: false, message: 'Product not found or unavailable' });
    }

    let targetStock = product.stockQuantity;
    let targetPrice = product.discountPrice > 0 ? product.discountPrice : product.price;

    if (variantId && product.variants && product.variants.length > 0) {
      const variantObj = product.variants.id(variantId);
      if (variantObj) {
        if (variantObj.status === 'inactive' || variantObj.isActive === false) {
          return res.status(400).json({ success: false, message: 'This variant is currently inactive or unavailable' });
        }
        targetStock = variantObj.stockQuantity;
        targetPrice = variantObj.discountPrice > 0 ? variantObj.discountPrice : variantObj.price;
      } else {
        return res.status(404).json({ success: false, message: 'Variant not found' });
      }
    }

    if (targetStock < quantity) {
      return res.status(400).json({ success: false, message: `Only ${targetStock} items in stock` });
    }

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = await Cart.create({ user: req.user._id, items: [] });
    }

    const existingIndex = cart.items.findIndex(
      item => item.product.toString() === productId && (item.variant ? item.variant.toString() === variantId : !variantId)
    );
    if (existingIndex > -1) {
      const newQty = cart.items[existingIndex].quantity + Number(quantity);
      if (targetStock < newQty) {
        return res.status(400).json({ success: false, message: `Cannot add more. Stock limit is ${targetStock}` });
      }
      cart.items[existingIndex].quantity = newQty;
      cart.items[existingIndex].price = targetPrice;
    } else {
      const newItem = {
        product: productId,
        quantity: Number(quantity),
        price: targetPrice
      };
      if (variantId) newItem.variant = variantId;
      cart.items.push(newItem);
    }

    await cart.save();
    return getCart(req, res);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateCartItemQuantity = async (req, res) => {
  try {
    const { productId, quantity, variantId } = req.body;
    if (quantity < 1) {
      return removeFromCart(req, res);
    }

    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

    let targetStock = product.stockQuantity;
    if (variantId && product.variants && product.variants.length > 0) {
      const variantObj = product.variants.id(variantId);
      if (variantObj) {
        if (variantObj.status === 'inactive' || variantObj.isActive === false) {
          return res.status(400).json({ success: false, message: 'This variant is currently inactive or unavailable' });
        }
        targetStock = variantObj.stockQuantity;
      }
    }

    if (targetStock < quantity) {
      return res.status(400).json({ success: false, message: `Only ${targetStock} items available` });
    }

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) return res.status(404).json({ success: false, message: 'Cart not found' });

    const itemIndex = cart.items.findIndex(
      item => item.product.toString() === productId && (item.variant ? item.variant.toString() === variantId : !variantId)
    );
    if (itemIndex > -1) {
      cart.items[itemIndex].quantity = Number(quantity);
      await cart.save();
    }

    return getCart(req, res);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const removeFromCart = async (req, res) => {
  try {
    const { productId, variantId } = req.params; // If we use param or body, let's keep it in body for remove
    // Note: Since removeFromCart is typically a DELETE route, params might not have variantId if not updated in routes.
    // Assuming standard REST, we might need variantId. Wait, frontend uses /api/cart/:productId. Let's see if variantId is passed as query.
    const vId = req.query.variantId;
    const cart = await Cart.findOne({ user: req.user._id });
    if (cart) {
      cart.items = cart.items.filter(item => {
        if (item.product.toString() !== productId) return true;
        if (vId && item.variant && item.variant.toString() === vId) return false;
        if (!vId && !item.variant) return false;
        return true;
      });
      await cart.save();
    }
    return getCart(req, res);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const applyCoupon = async (req, res) => {
  try {
    const { code } = req.body;
    if (!code) return res.status(400).json({ success: false, message: 'Coupon code required' });

    const cart = await Cart.findOne({ user: req.user._id }).populate({
      path: 'items.product',
      select: 'name slug price discountPrice images stockQuantity status unit category variants'
    });

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ success: false, message: 'Cart is empty' });
    }

    const validationResult = await validateAndCalculateCoupon({
      code,
      userId: req.user._id,
      cartItems: cart.items
    });

    if (!validationResult.valid) {
      return res.status(400).json({ success: false, message: validationResult.message });
    }

    cart.couponCode = validationResult.code;
    cart.discountAmount = validationResult.discountAmount;
    await cart.save();

    return getCart(req, res);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const removeCoupon = async (req, res) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id });
    if (cart) {
      cart.couponCode = '';
      cart.discountAmount = 0;
      await cart.save();
    }
    return getCart(req, res);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const clearCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id });
    if (cart) {
      cart.items = [];
      cart.couponCode = '';
      cart.discountAmount = 0;
      cart.totalAmount = 0;
      await cart.save();
    }
    return getCart(req, res);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
