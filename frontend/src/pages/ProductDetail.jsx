import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useAuth } from '../context/AuthContext';
import SEO from '../components/SEO';
import ProductCard from '../components/ProductCard';
import api from '../services/api';
import { FiStar, FiShoppingBag, FiHeart, FiTruck, FiShield, FiRotateCcw, FiCheck, FiMapPin } from 'react-icons/fi';

export default function ProductDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { user } = useAuth();

  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [selectedImage, setSelectedImage] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [loading, setLoading] = useState(true);

  // Tab State
  const [activeTab, setActiveTab] = useState('description'); // description, specs, reviews
  const [reviews, setReviews] = useState([]);
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  // Delivery check state
  const [pincode, setPincode] = useState('823001');
  const [pincodeMessage, setPincodeMessage] = useState('');

  useEffect(() => {
    fetchProductDetails();
  }, [slug]);

  const fetchProductDetails = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/products/${slug}`);
      if (res.data.success) {
        setProduct(res.data.product);
        setRelatedProducts(res.data.relatedProducts || []);
        setSelectedImage(res.data.product.images?.[0] || '');
        if (res.data.product.variants && res.data.product.variants.length > 0) {
          setSelectedVariant(res.data.product.variants[0]);
        } else {
          setSelectedVariant(null);
        }
        
        // Fetch reviews
        if (res.data.product._id) {
          const revRes = await api.get(`/reviews/product/${res.data.product._id}`).catch(() => ({ data: { reviews: [] } }));
          setReviews(revRes.data.reviews || []);
        }
      }
    } catch (err) {
      console.error('Fetch product detail error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleBuyNow = async () => {
    const variantId = selectedVariant ? selectedVariant._id : null;
    const success = await addToCart(product._id, quantity, variantId);
    if (success) {
      navigate('/checkout');
    }
  };

  const handleCheckPincode = async (e) => {
    e.preventDefault();
    try {
      const res = await api.get(`/delivery/check/${pincode}`);
      if (res.data.isServiceable) {
        setPincodeMessage(`✅ Express Delivery available to ${res.data.deliveryArea.areaName}! (${res.data.deliveryArea.estimatedDays})`);
      } else {
        setPincodeMessage(`❌ ${res.data.message}`);
      }
    } catch (err) {
      setPincodeMessage('Error checking pincode.');
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return alert('Please enter a review comment');
    try {
      setReviewSubmitting(true);
      const res = await api.post('/reviews', {
        productId: product._id,
        rating: newRating,
        comment: newComment
      });
      if (res.data.success) {
        alert('Thank you! Your review has been submitted successfully.');
        setNewComment('');
        fetchProductDetails();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error submitting review');
    } finally {
      setReviewSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 animate-pulse">
        <div className="w-56 h-4 bg-[#F1DCED] rounded-full mb-6"></div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
          <div className="space-y-4">
            <div className="w-full h-80 sm:h-[420px] bg-white rounded-3xl border border-[#E7B0DE]/40"></div>
            <div className="flex gap-3">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="w-16 h-16 bg-white rounded-xl border border-[#E7B0DE]/40"></div>
              ))}
            </div>
          </div>
          <div className="space-y-5">
            <div className="w-28 h-5 bg-[#F1DCED] rounded-full"></div>
            <div className="w-4/5 h-8 bg-[#E7B0DE]/60 rounded-xl"></div>
            <div className="w-1/2 h-4 bg-[#F1DCED] rounded-md"></div>
            <div className="w-40 h-10 bg-[#F1DCED] rounded-xl"></div>
            <div className="w-full h-24 bg-white rounded-2xl border border-[#E7B0DE]/40"></div>
            <div className="flex gap-3 pt-2">
              <div className="flex-1 h-12 bg-[#FFE7D6] rounded-2xl"></div>
              <div className="w-12 h-12 bg-white rounded-2xl border border-[#E7B0DE]/40"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <h2 className="text-2xl font-black text-[#400849] uppercase">Product Not Found</h2>
        <Link to="/shop" className="mt-4 inline-block px-6 py-2.5 bg-[#FF5A0A] text-white rounded-xl font-black shadow-md hover:bg-[#E04D05] transition">
          Return to Shop
        </Link>
      </div>
    );
  }

  const effectivePrice = selectedVariant 
    ? (selectedVariant.discountPrice > 0 ? selectedVariant.discountPrice : selectedVariant.price)
    : (product.discountPrice > 0 ? product.discountPrice : product.price);

  const originalPrice = selectedVariant
    ? (selectedVariant.discountPrice > 0 ? selectedVariant.price : null)
    : (product.discountPrice > 0 ? product.price : null);

  const discountPercent = originalPrice ? Math.round(((originalPrice - effectivePrice) / originalPrice) * 100) : 0;
  const currentStock = selectedVariant ? selectedVariant.stockQuantity : product.stockQuantity;
  const isWishlisted = isInWishlist(product._id);

  const jsonLdData = {
    "@context": "https://schema.org/",
    "@type": "Product",
    "name": product.name,
    "image": product.images || [],
    "description": product.description || '',
    "sku": product.sku || product._id,
    "brand": {
      "@type": "Brand",
      "name": product.brand || 'Gaya Jii Mart'
    },
    "offers": {
      "@type": "Offer",
      "priceCurrency": "INR",
      "price": effectivePrice,
      "availability": product.stockQuantity > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock"
    },
    ...(product.numReviews > 0 ? {
      "aggregateRating": {
        "@type": "AggregateRating",
        "ratingValue": product.ratings,
        "reviewCount": product.numReviews
      }
    } : {})
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-8">
      <SEO title={`${product.name} - Gaya Jii Mart`} description={product.description?.slice(0, 150)} />

      {/* Schema.org Product JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdData) }}
      />

      {/* Breadcrumb */}
      <nav className="text-xs text-[#400849]/60 font-semibold flex items-center gap-1.5">
        <Link to="/" className="hover:text-[#FF5A0A]">Home</Link>
        <span>/</span>
        <Link to="/shop" className="hover:text-[#FF5A0A]">Shop</Link>
        {product.category && (
          <>
            <span>/</span>
            <Link to={`/category/${product.category.slug}`} className="hover:text-[#FF5A0A]">
              {product.category.name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-[#400849] font-black truncate">{product.name}</span>
      </nav>

      {/* Main Product Showcase */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 bg-white p-4 sm:p-7 rounded-3xl border border-[#E7B0DE]/70 shadow-2xs">
        
        {/* Left: Image Gallery */}
        <div className="space-y-4">
          <div className="aspect-square bg-[#F8EEF6] rounded-2xl overflow-hidden border border-[#E7B0DE]/50 relative group">
            <img
              src={selectedImage || product.images?.[0]}
              alt={product.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          </div>

          {/* Thumbnails */}
          {product.images && product.images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImage(img)}
                  className={`w-16 h-16 rounded-xl overflow-hidden border-2 transition ${
                    selectedImage === img ? 'border-[#FF5A0A] ring-2 ring-[#FF5A0A]/20' : 'border-[#E7B0DE]/60'
                  }`}
                >
                  <img src={img} alt="Thumb" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Info & Actions */}
        <div className="space-y-6">
          <div>
            <span className="text-[11px] font-black text-[#FF5A0A] uppercase tracking-wider">
              {product.category?.name || product.brand || 'Gaya Jii Mart'}
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-[#400849] mt-1 leading-snug uppercase">
              {product.name}
            </h1>

            {/* Ratings */}
            <div className="flex items-center gap-2 mt-2">
              {product.numReviews && product.numReviews > 0 ? (
                <>
                  <div className="flex items-center text-[#FF5A0A] text-sm font-bold">
                    <FiStar className="fill-[#FF5A0A] text-[#FF5A0A] w-4 h-4 mr-1" />
                    {Number(product.ratings || 0).toFixed(1)}
                  </div>
                  <span className="text-xs text-[#400849]/30">|</span>
                  <span className="text-xs font-bold text-[#400849]/80">{product.numReviews} Customer Reviews</span>
                </>
              ) : (
                <span className="text-xs font-semibold text-[#400849]/60">Gaya Fresh Verified</span>
              )}
              <span className="text-xs text-[#400849]/30">|</span>
              <span className={`text-xs font-bold px-2 py-0.5 rounded-lg ${currentStock > 0 ? 'bg-[#F8EEF6] text-[#400849] border border-[#E7B0DE]' : 'bg-rose-100 text-rose-800'}`}>
                {currentStock > 0 ? `In Stock (${currentStock})` : 'Out of Stock'}
              </span>
            </div>
          </div>

          {/* Variant Selector */}
          {product.variants && product.variants.length > 0 && (
            <div className="pt-2">
              <span className="text-sm font-black text-[#400849] block mb-2 uppercase tracking-wide">Select Variant</span>
              <div className="flex flex-wrap gap-3">
                {product.variants.map(variant => (
                  <button
                    key={variant._id}
                    onClick={() => setSelectedVariant(variant)}
                    className={`relative border-2 rounded-xl py-2 px-4 transition flex flex-col items-center justify-center min-w-[90px] ${
                      selectedVariant?._id === variant._id 
                        ? 'border-[#FF5A0A] bg-[#F8EEF6] ring-2 ring-[#FF5A0A]/20' 
                        : 'border-[#E7B0DE] hover:border-[#FF5A0A] bg-white'
                    }`}
                  >
                    <span className={`text-sm font-black ${selectedVariant?._id === variant._id ? 'text-[#400849]' : 'text-[#400849]/70'}`}>
                      {variant.unit} {variant.weight ? `(${variant.weight})` : ''}
                    </span>
                    <span className="text-xs font-bold text-[#FF5A0A] mt-0.5">
                      ₹{variant.discountPrice > 0 ? variant.discountPrice : variant.price}
                    </span>
                    {variant.discountPrice > 0 && (
                      <span className="absolute -top-2.5 -right-2 bg-[#FF5A0A] text-white text-[10px] font-black px-1.5 py-0.5 rounded shadow-sm">
                        {Math.round(((variant.price - variant.discountPrice) / variant.price) * 100)}% OFF
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Pricing */}
          <div className="p-4 bg-[#F8EEF6] rounded-2xl border border-[#E7B0DE]/60 flex items-baseline gap-3">
            <span className="text-3xl font-black text-[#400849]">₹{effectivePrice}</span>
            {originalPrice && (
              <span className="text-sm font-bold text-[#400849]/50 line-through">₹{originalPrice}</span>
            )}
            {discountPercent > 0 && (
              <span className="bg-[#FF5A0A] text-white text-xs font-black px-2.5 py-1 rounded-full shadow-xs">
                Save {discountPercent}%
              </span>
            )}
            <span className="text-xs text-[#400849]/60 font-medium ml-auto">Inclusive of all taxes</span>
          </div>

          {/* Delivery Pincode Checker */}
          <div className="p-4 border border-[#E7B0DE]/70 rounded-2xl space-y-2">
            <h4 className="text-xs font-black text-[#400849] flex items-center gap-1.5 uppercase">
              <FiMapPin className="text-[#FF5A0A]" /> Check Delivery to Your Pincode in Gaya
            </h4>
            <form onSubmit={handleCheckPincode} className="flex gap-2">
              <input
                type="text"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                className="px-3 py-1.5 border border-[#E7B0DE] rounded-xl text-xs font-bold text-[#400849] focus:outline-none focus:border-[#400849]"
              />
              <button type="submit" className="px-4 py-1.5 bg-[#400849] text-white text-xs font-bold rounded-xl hover:bg-[#2A0530] transition">
                Check ETA
              </button>
            </form>
            {pincodeMessage && <p className="text-xs font-bold text-[#400849] mt-1">{pincodeMessage}</p>}
          </div>

          {/* Quantity Counter & CTA */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-4">
              <span className="text-xs font-black text-[#400849]">Quantity:</span>
              <div className="flex items-center border border-[#E7B0DE] rounded-xl bg-[#F8EEF6]">
                <button
                  onClick={() => setQuantity(q => Math.max(1, q - 1))}
                  className="px-3 py-1.5 text-[#400849] hover:bg-[#F3D9EE] rounded-l-xl font-black"
                >
                  -
                </button>
                <span className="px-4 text-sm font-black text-[#400849]">{quantity}</span>
                <button
                  onClick={() => setQuantity(q => Math.min(currentStock || 1, q + 1))}
                  className="px-3 py-1.5 text-[#400849] hover:bg-[#F3D9EE] rounded-r-xl font-black"
                >
                  +
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={() => addToCart(product._id, quantity, selectedVariant?._id)}
                disabled={currentStock <= 0}
                className="w-full py-3.5 px-4 bg-[#400849] hover:bg-[#2A0530] text-white font-black rounded-xl text-sm shadow-md transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <FiShoppingBag className="w-5 h-5 text-[#E7B0DE]" /> Add to Cart
              </button>
              <button
                onClick={handleBuyNow}
                disabled={currentStock <= 0}
                className="w-full py-3.5 px-4 bg-[#FF5A0A] hover:bg-[#E04D05] text-white font-black rounded-xl text-sm shadow-md transition disabled:opacity-50 disabled:cursor-not-allowed active:scale-95"
              >
                Buy Now
              </button>
            </div>

            <button
              onClick={() => toggleWishlist(product._id)}
              className="w-full py-2.5 text-xs font-bold text-[#400849] hover:text-[#FF5A0A] flex items-center justify-center gap-2 border border-[#E7B0DE] rounded-xl hover:bg-[#F8EEF6] transition"
            >
              <FiHeart className={`w-4 h-4 ${isWishlisted ? 'fill-rose-600 text-rose-600' : ''}`} />
              {isWishlisted ? 'Saved in Wishlist' : 'Add to Wishlist'}
            </button>
          </div>

          {/* Value Badges */}
          <div className="grid grid-cols-3 gap-2 pt-4 border-t border-[#E7B0DE]/40 text-center text-[11px] text-[#400849] font-bold">
            <div className="flex flex-col items-center">
              <FiTruck className="w-5 h-5 text-[#FF5A0A] mb-1" />
              <span>Fast Gaya Delivery</span>
            </div>
            <div className="flex flex-col items-center">
              <FiShield className="w-5 h-5 text-[#FF5A0A] mb-1" />
              <span>Cash on Delivery</span>
            </div>
            <div className="flex flex-col items-center">
              <FiRotateCcw className="w-5 h-5 text-[#FF5A0A] mb-1" />
              <span>Easy Returns</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs: Description, Specs, Reviews */}
      <div className="bg-white rounded-3xl border border-[#E7B0DE]/70 p-6 sm:p-8 shadow-xs">
        <div className="flex border-b border-[#E7B0DE]/40 gap-6">
          <button
            onClick={() => setActiveTab('description')}
            className={`pb-3 text-sm font-black border-b-2 uppercase transition ${
              activeTab === 'description' ? 'border-[#FF5A0A] text-[#FF5A0A]' : 'border-transparent text-[#400849]/60 hover:text-[#400849]'
            }`}
          >
            Description
          </button>
          <button
            onClick={() => setActiveTab('specs')}
            className={`pb-3 text-sm font-black border-b-2 uppercase transition ${
              activeTab === 'specs' ? 'border-[#FF5A0A] text-[#FF5A0A]' : 'border-transparent text-[#400849]/60 hover:text-[#400849]'
            }`}
          >
            Specifications
          </button>
          <button
            onClick={() => setActiveTab('reviews')}
            className={`pb-3 text-sm font-black border-b-2 uppercase transition ${
              activeTab === 'reviews' ? 'border-[#FF5A0A] text-[#FF5A0A]' : 'border-transparent text-[#400849]/60 hover:text-[#400849]'
            }`}
          >
            Customer Reviews ({reviews.length})
          </button>
        </div>

        <div className="py-6">
          {activeTab === 'description' && (
            <div className="text-sm text-[#400849] font-medium leading-relaxed whitespace-pre-line">
              {product.description}
            </div>
          )}

          {activeTab === 'specs' && (
            <div className="max-w-xl">
              {product.specifications && product.specifications.length > 0 ? (
                <table className="w-full text-xs text-left border border-[#E7B0DE] rounded-xl overflow-hidden">
                  <tbody>
                    {product.specifications.map((spec, i) => (
                      <tr key={i} className={i % 2 === 0 ? 'bg-[#F8EEF6]' : 'bg-white'}>
                        <td className="px-4 py-2.5 font-bold text-[#400849] border-r border-[#E7B0DE] w-1/3">{spec.key}</td>
                        <td className="px-4 py-2.5 text-[#400849]">{spec.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="text-xs text-[#400849]/60">Standard specifications apply.</p>
              )}
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className="space-y-8">
              {/* Reviews List */}
              <div className="space-y-4">
                {reviews.length === 0 ? (
                  <p className="text-xs text-[#400849]/60">No customer reviews yet. Be the first to review!</p>
                ) : (
                  reviews.map((rev) => (
                    <div key={rev._id} className="p-4 bg-[#F8EEF6] rounded-2xl border border-[#E7B0DE]/60">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-[#400849]">{rev.userName}</span>
                          {rev.isVerifiedPurchase && (
                            <span className="inline-flex items-center text-[10px] font-black text-white bg-[#FF5A0A] px-2 py-0.5 rounded-full shadow-2xs">
                              <FiCheck className="w-3 h-3 mr-0.5" /> Verified Purchase
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-[#400849]/50">{new Date(rev.createdAt).toLocaleDateString()}</span>
                      </div>
                      <div className="flex items-center text-[#FF5A0A] text-xs my-1">
                        {[...Array(5)].map((_, i) => (
                          <FiStar key={i} className={`w-3.5 h-3.5 ${i < rev.rating ? 'fill-[#FF5A0A]' : 'text-gray-300'}`} />
                        ))}
                      </div>
                      <p className="text-xs text-[#400849] mt-1">{rev.comment}</p>
                    </div>
                  ))
                )}
              </div>

              {/* Write Review Form */}
              {user ? (
                <form onSubmit={handleReviewSubmit} className="p-5 bg-[#F8EEF6] rounded-2xl border border-[#E7B0DE] space-y-3">
                  <h4 className="font-black text-xs text-[#400849] uppercase tracking-wide">Write a Customer Review</h4>
                  <div>
                    <label className="text-xs text-[#400849]/70 font-bold block mb-1">Rating</label>
                    <select
                      value={newRating}
                      onChange={(e) => setNewRating(Number(e.target.value))}
                      className="px-3 py-1.5 bg-white border border-[#E7B0DE] rounded-xl text-xs font-bold text-[#400849]"
                    >
                      <option value={5}>5 Stars - Excellent</option>
                      <option value={4}>4 Stars - Good</option>
                      <option value={3}>3 Stars - Average</option>
                      <option value={2}>2 Stars - Poor</option>
                      <option value={1}>1 Star - Terrible</option>
                    </select>
                  </div>
                  <div>
                    <textarea
                      rows={3}
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      placeholder="Share your experience with this product..."
                      className="w-full p-3 bg-white border border-[#E7B0DE] rounded-xl text-xs text-[#400849] focus:outline-none focus:border-[#400849]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={reviewSubmitting}
                    className="px-5 py-2 bg-[#FF5A0A] hover:bg-[#E04D05] text-white text-xs font-black rounded-xl shadow-md transition active:scale-95"
                  >
                    Submit Review
                  </button>
                </form>
              ) : (
                <div className="p-4 bg-[#F8EEF6] text-center rounded-xl text-xs text-[#400849] font-medium border border-[#E7B0DE]">
                  Please <Link to="/login" className="text-[#FF5A0A] font-bold underline">Login</Link> to submit a product review.
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-black text-[#400849] uppercase tracking-tight">Related Products</h2>
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {relatedProducts.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
