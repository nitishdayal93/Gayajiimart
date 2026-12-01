import { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';

const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const { user } = useAuth();
  const [cart, setCart] = useState({ items: [], totalAmount: 0, discountAmount: 0, couponCode: '' });
  const [loading, setLoading] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const fetchCart = useCallback(async () => {
    if (!user) {
      setCart({ items: [], totalAmount: 0, discountAmount: 0, couponCode: '' });
      return;
    }
    try {
      setLoading(true);
      const res = await api.get('/cart');
      if (res.data.success) {
        setCart(res.data.cart);
      }
    } catch (err) {
      console.error('Fetch cart error:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchCart();
  }, [user, fetchCart]);

  const addToCart = useCallback(async (productId, quantity = 1, variantId = null) => {
    if (!user) {
      alert('Please log in to add items to your cart.');
      return false;
    }
    try {
      const payload = { productId, quantity };
      if (variantId) payload.variantId = variantId;
      const res = await api.post('/cart/add', payload);
      if (res.data.success) {
        setCart(res.data.cart);
        setIsDrawerOpen(true);
        return true;
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error adding item to cart');
      return false;
    }
  }, [user]);

  const updateQuantity = useCallback(async (productId, quantity, variantId = null) => {
    try {
      const payload = { productId, quantity };
      if (variantId) payload.variantId = variantId;
      const res = await api.put('/cart/update', payload);
      if (res.data.success) {
        setCart(res.data.cart);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error updating quantity');
    }
  }, []);

  const removeFromCart = useCallback(async (productId, variantId = null) => {
    try {
      const url = variantId ? `/cart/remove/${productId}?variantId=${variantId}` : `/cart/remove/${productId}`;
      const res = await api.delete(url);
      if (res.data.success) {
        setCart(res.data.cart);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error removing item');
    }
  }, []);

  const clearCart = useCallback(async () => {
    try {
      const res = await api.delete('/cart/clear');
      if (res.data.success) {
        setCart(res.data.cart);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error clearing cart');
    }
  }, []);

  const applyCoupon = useCallback(async (code) => {
    try {
      const res = await api.post('/cart/apply-coupon', { code });
      if (res.data.success) {
        setCart(res.data.cart);
        return { success: true, message: 'Coupon applied successfully!' };
      }
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Failed to apply coupon' };
    }
  }, []);

  const removeCoupon = useCallback(async () => {
    try {
      const res = await api.post('/cart/remove-coupon');
      if (res.data.success) {
        setCart(res.data.cart);
      }
    } catch (err) {
      console.error(err);
    }
  }, []);

  const totalItemsCount = cart.items ? cart.items.reduce((sum, i) => sum + i.quantity, 0) : 0;

  const value = useMemo(() => ({
    cart,
    loading,
    totalItemsCount,
    isDrawerOpen,
    setIsDrawerOpen,
    fetchCart,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    applyCoupon,
    removeCoupon
  }), [
    cart,
    loading,
    totalItemsCount,
    isDrawerOpen,
    fetchCart,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    applyCoupon,
    removeCoupon
  ]);

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
};

const defaultCartContext = {
  cart: { items: [], totalAmount: 0, discountAmount: 0, couponCode: '' },
  loading: false,
  totalItemsCount: 0,
  isDrawerOpen: false,
  setIsDrawerOpen: () => {},
  fetchCart: async () => {},
  addToCart: async () => false,
  updateQuantity: async () => {},
  removeFromCart: async () => {},
  clearCart: async () => {},
  applyCoupon: async () => ({ success: false }),
  removeCoupon: async () => {}
};

export const useCart = () => useContext(CartContext) || defaultCartContext;

export default CartContext;
