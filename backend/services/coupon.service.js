import Coupon from '../models/coupon.model.js';
import Order from '../models/order.model.js';

/**
 * Authoritative Backend Coupon Validation & Discount Calculation Engine
 * 
 * @param {Object} params
 * @param {string} params.code - Coupon promo code entered
 * @param {string} [params.userId] - Optional User ID applying coupon
 * @param {Array} params.cartItems - Array of populated or raw cart items [{ product, quantity, price }]
 * @returns {Promise<Object>} Structured validation and calculation result
 */
export const validateAndCalculateCoupon = async ({ code, userId, cartItems = [] }) => {
  if (!code || typeof code !== 'string' || !code.trim()) {
    return { valid: false, message: 'Coupon code is required' };
  }

  const cleanCode = code.trim().toUpperCase();
  const coupon = await Coupon.findOne({ code: cleanCode });

  if (!coupon) {
    return { valid: false, message: 'Invalid coupon code' };
  }

  // 1. Is Active Check
  if (!coupon.isActive) {
    return { valid: false, message: 'This coupon is currently disabled' };
  }

  // 2. Validity Date Checks
  const now = new Date();
  if (now < new Date(coupon.startDate)) {
    return { valid: false, message: 'This promotional offer has not started yet' };
  }

  if (now > new Date(coupon.expiryDate)) {
    return { valid: false, message: 'This coupon code has expired' };
  }

  // 3. Total Usage Limit Check
  if (coupon.usageLimit > 0 && coupon.timesUsed >= coupon.usageLimit) {
    return { valid: false, message: 'This coupon code has reached its maximum total usage limit' };
  }

  // 4. Per Customer Usage Limit Check
  if (userId && coupon.perCustomerUsageLimit > 0) {
    const userUsageCount = await Order.countDocuments({
      user: userId,
      couponCode: coupon.code,
      orderStatus: { $ne: 'Cancelled' }
    });
    if (userUsageCount >= coupon.perCustomerUsageLimit) {
      return {
        valid: false,
        message: `You have reached the limit for using this coupon (${coupon.perCustomerUsageLimit} time${coupon.perCustomerUsageLimit > 1 ? 's' : ''})`
      };
    }
  }

  // 5. First Order Only Rule Check
  if (userId && coupon.firstOrderOnly) {
    const previousOrdersCount = await Order.countDocuments({
      user: userId,
      orderStatus: { $ne: 'Cancelled' }
    });
    if (previousOrdersCount > 0) {
      return { valid: false, message: 'This promo code is reserved for first-time orders only' };
    }
  }

  // 6. Calculate Eligible Items & Amount
  if (!Array.isArray(cartItems) || cartItems.length === 0) {
    return { valid: false, message: 'Your cart is empty' };
  }

  let eligibleAmount = 0;
  const hasProdRestrictions = Array.isArray(coupon.applicableProducts) && coupon.applicableProducts.length > 0;
  const hasCatRestrictions = Array.isArray(coupon.applicableCategories) && coupon.applicableCategories.length > 0;

  for (const item of cartItems) {
    const prodObj = item.product || {};
    const prodId = prodObj._id ? prodObj._id.toString() : (typeof item.product === 'string' ? item.product : item.product?.toString());
    
    let catId = null;
    if (prodObj.category) {
      catId = prodObj.category._id ? prodObj.category._id.toString() : prodObj.category.toString();
    }

    let isEligible = true;

    if (hasProdRestrictions && hasCatRestrictions) {
      const prodMatch = coupon.applicableProducts.some(p => p.toString() === prodId);
      const catMatch = catId && coupon.applicableCategories.some(c => c.toString() === catId);
      isEligible = prodMatch || catMatch;
    } else if (hasProdRestrictions) {
      isEligible = coupon.applicableProducts.some(p => p.toString() === prodId);
    } else if (hasCatRestrictions) {
      isEligible = catId && coupon.applicableCategories.some(c => c.toString() === catId);
    }

    if (isEligible) {
      const effectivePrice = prodObj.discountPrice > 0 
        ? prodObj.discountPrice 
        : (prodObj.price || item.price || 0);
      eligibleAmount += effectivePrice * (item.quantity || 1);
    }
  }

  if (eligibleAmount <= 0) {
    return { valid: false, message: 'None of the items in your cart qualify for this coupon' };
  }

  // 7. Minimum Order Value Check
  const minRequired = coupon.minOrderAmount || 0;
  if (eligibleAmount < minRequired) {
    return {
      valid: false,
      message: `Minimum eligible order amount of ₹${minRequired.toLocaleString('en-IN')} is required for this coupon`
    };
  }

  // 8. Calculate Authoritative Discount Amount
  let rawDiscount = 0;
  const discountType = (coupon.discountType || 'PERCENTAGE').toUpperCase();

  if (discountType === 'PERCENTAGE') {
    rawDiscount = (eligibleAmount * coupon.discountValue) / 100;
    const maxCap = coupon.maxDiscountAmount || 0;
    if (maxCap > 0 && rawDiscount > maxCap) {
      rawDiscount = maxCap;
    }
  } else {
    rawDiscount = coupon.discountValue;
  }

  // Discount cannot exceed eligible amount
  const finalDiscount = Math.min(rawDiscount, eligibleAmount);

  return {
    valid: true,
    code: coupon.code,
    couponId: coupon._id,
    description: coupon.description,
    discountType,
    discountValue: coupon.discountValue,
    eligibleAmount,
    discountAmount: Math.round(finalDiscount),
    message: 'Coupon code applied successfully'
  };
};
