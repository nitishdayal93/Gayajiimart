import DeliveryArea from '../models/deliveryArea.model.js';
import { calculateDistance } from '../utils/distance.util.js';

/**
 * Reusable helper to check delivery availability & calculate delivery charges.
 * @param {Object} options
 * @param {string} options.pincode - 6-digit PIN code
 * @param {number} [options.orderAmount=0] - Cart items subtotal
 * @param {number} [options.lat] - Customer latitude
 * @param {number} [options.lng] - Customer longitude
 * @returns {Promise<Object>} Delivery availability result
 */
export const checkDeliveryAvailability = async ({ pincode, orderAmount = 0, lat, lng }) => {
  const cleanPincode = String(pincode || '').trim();

  // Validate pincode format
  if (!cleanPincode || !/^\d{6}$/.test(cleanPincode)) {
    return {
      pincode: cleanPincode,
      serviceable: false,
      message: 'Invalid PIN code format. Please provide a 6-digit numeric PIN code.'
    };
  }

  // Find delivery configuration
  const deliveryArea = await DeliveryArea.findOne({ pincode: cleanPincode });

  if (!deliveryArea || (!deliveryArea.isServiceable && !deliveryArea.isActive)) {
    return {
      pincode: cleanPincode,
      serviceable: false,
      message: 'Delivery is currently unavailable at this PIN code.'
    };
  }

  const minOrderVal = deliveryArea.minimumOrderValue || 0;
  const freeAbove = deliveryArea.freeDeliveryAbove ?? deliveryArea.minFreeDeliveryAmount ?? 499;
  const configuredCharge = deliveryArea.deliveryCharge ?? 30;
  const minDays = deliveryArea.estimatedDeliveryMinDays ?? 1;
  const maxDays = deliveryArea.estimatedDeliveryMaxDays ?? 2;

  // Check minimum order requirement
  const minOrderMet = Number(orderAmount) >= minOrderVal;

  // Calculate dynamic delivery charge
  let calculatedDeliveryCharge = configuredCharge;
  if (freeAbove > 0 && Number(orderAmount) >= freeAbove) {
    calculatedDeliveryCharge = 0;
  }

  // Optional distance calculation for display (range restriction check is disabled)
  let distanceKm = null;
  const storeLat = process.env.STORE_LATITUDE ? Number(process.env.STORE_LATITUDE) : null;
  const storeLng = process.env.STORE_LONGITUDE ? Number(process.env.STORE_LONGITUDE) : null;

  if (lat && lng && storeLat && storeLng) {
    distanceKm = calculateDistance(storeLat, storeLng, Number(lat), Number(lng));
  }

  return {
    pincode: cleanPincode,
    serviceable: true,
    area: deliveryArea.areaName,
    city: deliveryArea.city,
    district: deliveryArea.district || deliveryArea.city,
    state: deliveryArea.state,
    country: deliveryArea.country || 'India',
    deliveryCharge: calculatedDeliveryCharge,
    standardDeliveryCharge: configuredCharge,
    freeDeliveryAbove: freeAbove,
    minimumOrderValue: minOrderVal,
    minOrderMet,
    estimatedDeliveryMinDays: minDays,
    estimatedDeliveryMaxDays: maxDays,
    estimatedDays: deliveryArea.estimatedDays || `${minDays}-${maxDays} Days`,
    available: true,
    distanceKm,
    radiusKm: null,
    message: minOrderMet
      ? `Delivery available for ${deliveryArea.areaName}, ${deliveryArea.city}`
      : `Minimum order value of ₹${minOrderVal} required for delivery to ${cleanPincode}`
  };
};
