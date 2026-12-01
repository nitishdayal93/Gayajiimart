import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import SEO from '../components/SEO';
import { FiTrash2, FiShoppingBag, FiArrowRight, FiTag, FiCheck, FiAlertCircle } from 'react-icons/fi';

export default function CartPage() {
  const { cart, updateQuantity, removeFromCart, clearCart, applyCoupon, removeCoupon, totalItemsCount } = useCart();
  const [couponCode, setCouponCode] = useState('');
  const [couponMsg, setCouponMsg] = useState(null);
  const navigate = useNavigate();

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    const res = await applyCoupon(couponCode);
    setCouponMsg(res);
  };

  const items = cart.items || [];
  const itemsSubtotal = cart.totalAmount + (cart.discountAmount || 0);
  const deliveryCharge = itemsSubtotal >= 499 || items.length === 0 ? 0 : 30;
  const finalPayable = Math.max(0, cart.totalAmount + deliveryCharge);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <SEO title="Shopping Cart - Gaya Jii Mart" noindex={true} />

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900">
            Shopping Cart ({totalItemsCount} {totalItemsCount === 1 ? 'item' : 'items'})
          </h1>
          <p className="text-xs text-gray-500 mt-1">Review your selected products before proceeding to checkout.</p>
        </div>
        {items.length > 0 && (
          <button
            onClick={() => {
              if (window.confirm('Are you sure you want to clear your entire cart?')) {
                clearCart();
              }
            }}
            className="px-3.5 py-2 text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl transition border border-rose-200 flex items-center gap-1.5"
          >
            <FiTrash2 /> Clear Cart
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="bg-white border border-gray-100 rounded-3xl p-12 text-center shadow-xs">
          <FiShoppingBag className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-lg font-bold text-gray-800">Your cart is currently empty</h2>
          <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
            Browse our wide selection of fresh vegetables, groceries, sweets, and electronics.
          </p>
          <Link
            to="/shop"
            className="mt-6 inline-flex items-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl shadow-md transition"
          >
            Start Shopping Now <FiArrowRight />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Cart Table / Items */}
          <div className="lg:col-span-2 bg-white rounded-3xl border border-gray-100 p-6 shadow-xs space-y-4">
            <div className="divide-y divide-gray-100">
              {items.map((item) => {
                const prod = item.product;
                if (!prod) return null;
                
                let price = prod.discountPrice > 0 ? prod.discountPrice : prod.price;
                let unit = prod.unit || 'unit';
                const variantId = item.variant;
                let maxStock = prod.stockQuantity || 0;
                
                if (variantId && prod.variants && prod.variants.length > 0) {
                  const selectedVariant = prod.variants.find(v => v._id.toString() === variantId.toString());
                  if (selectedVariant) {
                    price = selectedVariant.discountPrice > 0 ? selectedVariant.discountPrice : selectedVariant.price;
                    unit = selectedVariant.unit || unit;
                    maxStock = selectedVariant.stockQuantity !== undefined ? selectedVariant.stockQuantity : maxStock;
                  }
                }
                
                const isOutOfStock = maxStock === 0 || prod.status !== 'active';
                const isAtStockLimit = item.quantity >= maxStock;

                return (
                  <div key={`${prod._id}-${variantId || 'base'}`} className="py-4 flex flex-col sm:flex-row items-center gap-4">
                    <img
                      src={prod.images?.[0] || 'https://via.placeholder.com/100'}
                      alt={prod.name}
                      className="w-20 h-20 object-cover rounded-xl border border-gray-200 shrink-0"
                    />
                    <div className="flex-1 min-w-0 text-center sm:text-left">
                      <Link to={`/product/${prod.slug || prod._id}`} className="font-bold text-gray-900 text-sm hover:text-emerald-600 line-clamp-1">
                        {prod.name}
                      </Link>
                      <p className="text-xs text-gray-500 mt-0.5">
                        ₹{price} / {unit}
                        {prod.discountPrice > 0 && !variantId && (
                          <span className="ml-2 line-through text-gray-400">₹{prod.price}</span>
                        )}
                      </p>

                      {/* Stock Warning Badges */}
                      {isOutOfStock ? (
                        <p className="text-[11px] font-bold text-rose-600 mt-1 flex items-center gap-1">
                          <FiAlertCircle className="w-3.5 h-3.5" /> Out of stock / Unavailable
                        </p>
                      ) : isAtStockLimit ? (
                        <p className="text-[11px] font-semibold text-amber-600 mt-1 flex items-center gap-1">
                          <FiAlertCircle className="w-3.5 h-3.5" /> Max available stock reached ({maxStock} max)
                        </p>
                      ) : maxStock <= 5 ? (
                        <p className="text-[11px] font-semibold text-amber-600 mt-1">
                          Only {maxStock} left in stock!
                        </p>
                      ) : null}
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="flex items-center border border-gray-300 rounded-lg overflow-hidden">
                        <button
                          onClick={() => updateQuantity(prod._id, item.quantity - 1, variantId)}
                          className="px-3 py-1 font-bold text-gray-600 hover:bg-gray-100 transition"
                        >
                          -
                        </button>
                        <span className="px-3 text-xs font-bold min-w-[28px] text-center">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(prod._id, item.quantity + 1, variantId)}
                          disabled={isAtStockLimit || isOutOfStock}
                          className="px-3 py-1 font-bold text-gray-600 hover:bg-gray-100 disabled:opacity-30 disabled:hover:bg-transparent transition"
                        >
                          +
                        </button>
                      </div>

                      <span className="text-sm font-extrabold text-gray-900 w-20 text-right">
                        ₹{price * item.quantity}
                      </span>

                      <button
                        onClick={() => removeFromCart(prod._id, variantId)}
                        className="p-2 text-gray-400 hover:text-red-600 transition"
                        title="Remove"
                      >
                        <FiTrash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Order Summary & Coupon */}
          <div className="space-y-6">
            
            {/* Coupon Box */}
            <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-xs space-y-3">
              <h3 className="font-bold text-sm text-gray-900 flex items-center gap-2">
                <FiTag className="text-emerald-600" /> Apply Promo Coupon
              </h3>

              {cart.couponCode ? (
                <div className="p-3 bg-emerald-50 rounded-xl flex items-center justify-between border border-emerald-200">
                  <div>
                    <span className="text-xs font-bold text-emerald-800">{cart.couponCode}</span>
                    <p className="text-[10px] text-emerald-600">Saved ₹{cart.discountAmount}</p>
                  </div>
                  <button onClick={removeCoupon} className="text-xs font-bold text-red-600 hover:underline">
                    Remove
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Enter code (e.g. WELCOME100)"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-xl text-xs font-bold uppercase focus:outline-none focus:border-emerald-600"
                  />
                  <button type="submit" className="px-4 py-2 bg-gray-900 text-white text-xs font-bold rounded-xl hover:bg-gray-800 transition">
                    Apply
                  </button>
                </form>
              )}

              {couponMsg && (
                <p className={`text-xs font-semibold ${couponMsg.success ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {couponMsg.message}
                </p>
              )}
            </div>

            {/* Bill Summary */}
            <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-xs space-y-4">
              <h3 className="font-bold text-base text-gray-900 border-b border-gray-100 pb-3">Bill Details</h3>
              <div className="space-y-2 text-xs text-gray-600">
                <div className="flex justify-between">
                  <span>Item Subtotal</span>
                  <span className="font-bold text-gray-900">₹{itemsSubtotal}</span>
                </div>
                {cart.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-600 font-bold">
                    <span>Coupon Discount</span>
                    <span>-₹{cart.discountAmount}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Delivery Charge</span>
                  <span>{deliveryCharge === 0 ? <strong className="text-emerald-600">FREE</strong> : `₹${deliveryCharge}`}</span>
                </div>
              </div>

              <div className="pt-3 border-t border-gray-100 flex justify-between items-baseline font-extrabold text-base text-gray-900">
                <span>Total Amount</span>
                <span className="text-lg text-emerald-600">₹{finalPayable}</span>
              </div>

              <button
                onClick={() => navigate('/checkout')}
                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl shadow-md transition flex items-center justify-center gap-2"
              >
                Proceed to Checkout <FiArrowRight />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
