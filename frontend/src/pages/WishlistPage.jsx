import { useWishlist } from '../context/WishlistContext';
import SEO from '../components/SEO';
import ProductCard from '../components/ProductCard';
import { Link } from 'react-router-dom';
import { FiHeart, FiArrowRight } from 'react-icons/fi';

export default function WishlistPage() {
  const { wishlist, loading } = useWishlist();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <SEO title="My Wishlist - Gaya Jii Mart" />

      <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 flex items-center gap-2">
        <FiHeart className="text-rose-500 fill-rose-500" /> My Saved Wishlist ({wishlist.length})
      </h1>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-gray-100 animate-pulse rounded-2xl h-72"></div>
          ))}
        </div>
      ) : wishlist.length === 0 ? (
        <div className="bg-white border border-gray-100 rounded-3xl p-12 text-center shadow-xs">
          <FiHeart className="w-16 h-16 text-gray-300 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-gray-800">Your wishlist is empty</h2>
          <p className="text-xs text-gray-500 mt-1">Explore our product catalog and click the heart icon to save products for later.</p>
          <Link
            to="/shop"
            className="mt-6 inline-flex items-center gap-2 px-6 py-3 bg-emerald-600 text-white font-bold text-xs rounded-xl shadow-md"
          >
            Explore Shop <FiArrowRight />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
          {wishlist.map((p) => (
            <ProductCard key={p._id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
