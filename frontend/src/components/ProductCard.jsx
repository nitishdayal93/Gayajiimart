import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { FiHeart, FiPlus, FiStar } from 'react-icons/fi';

export default function ProductCard({ product }) {
  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();

  if (!product) return null;

  const price = product.discountPrice > 0 ? product.discountPrice : product.price;
  const originalPrice = product.discountPrice > 0 ? product.price : null;
  const discountPercent = originalPrice ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0;
  const isWishlisted = isInWishlist(product._id);
  const isOutOfStock = product.stockQuantity !== undefined && product.stockQuantity <= 0;

  return (
    <div className="bg-white border border-[#E7B0DE]/70 rounded-2xl overflow-hidden shadow-2xs hover:shadow-md hover:border-[#FF5A0A] transition-all duration-200 flex flex-col group relative">
      
      {/* Discount Badge */}
      {discountPercent > 0 && (
        <span className="absolute top-2 left-2 z-10 bg-[#FF5A0A] text-white text-[10px] font-black px-1.5 py-0.5 rounded-md shadow-2xs">
          {discountPercent}% OFF
        </span>
      )}

      {/* Wishlist Button */}
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          toggleWishlist(product._id);
        }}
        className="absolute top-2 right-2 z-10 w-7 h-7 rounded-full bg-white/95 backdrop-blur-xs border border-[#E7B0DE] shadow-2xs flex items-center justify-center text-[#400849]/50 hover:text-rose-500 transition-all"
        title="Save to Wishlist"
        aria-label="Wishlist"
      >
        <FiHeart className={`w-3.5 h-3.5 ${isWishlisted ? 'fill-rose-500 text-rose-500' : ''}`} />
      </button>

      {/* Product Image */}
      <Link
        to={`/product/${product.slug || product._id}`}
        className="block relative aspect-square overflow-hidden bg-[#F8EEF6] border-b border-[#E7B0DE]/30"
      >
        <img
          src={product.images?.[0] || product.image || 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=80'}
          alt={product.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          loading="lazy"
        />
        {isOutOfStock && (
          <div className="absolute inset-0 bg-white/80 backdrop-blur-2xs flex items-center justify-center">
            <span className="bg-[#400849] text-white text-[11px] font-black px-2.5 py-0.5 rounded-md">
              Out of Stock
            </span>
          </div>
        )}
      </Link>

      {/* Product Details */}
      <div className="p-3 sm:p-3.5 flex-1 flex flex-col justify-between space-y-2">
        <div>
          <div className="text-[10px] font-black text-[#FF5A0A] uppercase tracking-wider truncate mb-0.5">
            {product.category?.name || product.brand || 'Gaya Jii Mart'}
          </div>
          <Link to={`/product/${product.slug || product._id}`}>
            <h3 className="text-xs sm:text-sm font-bold text-[#400849] group-hover:text-[#FF5A0A] transition-colors line-clamp-2 leading-snug min-h-[2.4rem]">
              {product.name}
            </h3>
          </Link>

          {/* Rating */}
          {product.numReviews && product.numReviews > 0 ? (
            <div className="flex items-center gap-1 mt-1 text-xs text-[#FF5A0A] font-bold">
              <FiStar className="w-3 h-3 fill-[#FF5A0A] text-[#FF5A0A]" />
              <span className="text-[#400849] font-black text-[11px]">{Number(product.ratings || 0).toFixed(1)}</span>
              <span className="text-[#400849]/50 font-normal text-[10px]">({product.numReviews})</span>
            </div>
          ) : (
            <div className="text-[10px] text-[#400849]/50 font-medium mt-1">
              Gaya Fresh
            </div>
          )}
        </div>

        {/* Pricing & Add Button */}
        <div className="pt-2 border-t border-[#E7B0DE]/30 flex items-center justify-between gap-1.5">
          <div className="min-w-0">
            <div className="text-sm sm:text-base font-black text-[#400849] leading-none truncate">
              ₹{price}
              <span className="text-[10px] text-[#400849]/50 font-normal ml-0.5">/ {product.unit || 'pack'}</span>
            </div>
            {originalPrice && (
              <div className="text-[10px] text-[#400849]/50 line-through mt-0.5">
                ₹{originalPrice}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => addToCart(product._id, 1)}
            disabled={isOutOfStock}
            className={`px-3 py-1.5 rounded-lg font-black text-xs flex items-center gap-1 transition-all shrink-0 ${
              !isOutOfStock
                ? 'bg-[#FF5A0A] hover:bg-[#E04D05] text-white shadow-2xs active:scale-95'
                : 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
            }`}
          >
            <FiPlus className="w-3.5 h-3.5" />
            <span>ADD</span>
          </button>
        </div>
      </div>
    </div>
  );
}