import express from 'express';
import {
  getWishlist,
  toggleWishlistItem,
  addToWishlist,
  removeFromWishlist
} from '../controllers/wishlist.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = express.Router();

router.use(protect);
router.get('/', getWishlist);
router.post('/toggle', toggleWishlistItem);
router.post('/:productId', addToWishlist);
router.delete('/:productId', removeFromWishlist);

export default router;
