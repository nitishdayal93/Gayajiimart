import { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';

const WishlistContext = createContext();

export const WishlistProvider = ({ children }) => {
  const { user } = useAuth();
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchWishlist = useCallback(async () => {
    if (!user) {
      setWishlist([]);
      return;
    }
    try {
      setLoading(true);
      const res = await api.get('/wishlist');
      if (res.data.success) {
        setWishlist(res.data.wishlist.products || []);
      }
    } catch (err) {
      console.error('Fetch wishlist error:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchWishlist();
  }, [user, fetchWishlist]);

  const toggleWishlist = useCallback(async (productId) => {
    if (!user) {
      window.location.href = '/login';
      return false;
    }
    try {
      const res = await api.post('/wishlist/toggle', { productId });
      if (res.data.success) {
        setWishlist(res.data.wishlist.products || []);
        return true;
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error updating wishlist');
      return false;
    }
  }, [user]);

  const isInWishlist = useCallback((productId) => {
    return wishlist.some(p => (p._id || p) === productId);
  }, [wishlist]);

  const value = useMemo(() => ({
    wishlist,
    loading,
    fetchWishlist,
    toggleWishlist,
    isInWishlist,
    wishlistCount: wishlist.length
  }), [wishlist, loading, fetchWishlist, toggleWishlist, isInWishlist]);

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
};

const defaultWishlistContext = {
  wishlist: [],
  loading: false,
  fetchWishlist: async () => {},
  toggleWishlist: async () => false,
  isInWishlist: () => false,
  wishlistCount: 0
};

export const useWishlist = () => useContext(WishlistContext) || defaultWishlistContext;

export default WishlistContext;
