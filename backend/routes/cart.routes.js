import express from 'express';
import {
  getCart,
  addToCart,
  updateCartItemQuantity,
  removeFromCart,
  clearCart,
  applyCoupon,
  removeCoupon
} from '../controllers/cart.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = express.Router();

router.use(protect); // All cart endpoints require user login

router.get('/', getCart);
router.post('/add', addToCart);
router.put('/update', updateCartItemQuantity);
router.delete('/clear', clearCart);
router.delete('/remove/:productId', removeFromCart);
router.post('/apply-coupon', applyCoupon);
router.post('/remove-coupon', removeCoupon);

export default router;
