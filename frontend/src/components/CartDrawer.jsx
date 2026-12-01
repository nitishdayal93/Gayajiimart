import { useCart } from '../context/CartContext';
import { Link } from 'react-router-dom';
import { FiX, FiTrash2, FiShoppingBag, FiArrowRight } from 'react-icons/fi';

export default function CartDrawer() {
  const { cart, isDrawerOpen, setIsDrawerOpen, updateQuantity, removeFromCart, clearCart } = useCart();

  if (!isDrawerOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Overlay Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-2xs transition-opacity"
        onClick={() => setIsDrawerOpen(false)}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col">
          {/* Header */}
          <div className="p-4 bg-[#400849] text-white flex items-center justify-between border-b border-white/10">
            <div className="flex items-center gap-2">
              <FiShoppingBag className="w-6 h-6 text-[#FF5A0A]" />
              <h2 className="text-lg font-black uppercase tracking-tight">Your Cart ({cart.items?.length || 0})</h2>
            </div>
            <div className="flex items-center gap-2">
              {cart.items && cart.items.length > 0 && (
                <button
                  onClick={() => {
                    if (window.confirm('Clear all items from your cart?')) {
                      clearCart();
                    }
                  }}
                  className="text-xs font-bold px-2.5 py-1 bg-white/10 hover:bg-[#FF5A0A] rounded text-[#E7B0DE] hover:text-white transition-colors"
                  title="Clear Cart"
                >
                  Clear Cart
                </button>
              )}
              <button
                onClick={() => setIsDrawerOpen(false)}
                className="p-1 rounded-full hover:bg-white/10 text-white transition"
              >
                <FiX className="w-6 h-6" />
              </button>
            </div>
          </div>

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 divide-y divide-[#E7B0DE]/30">
            {(!cart.items || cart.items.length === 0) ? (
              <div className="text-center py-12">
                <FiShoppingBag className="w-16 h-16 mx-auto text-[#E7B0DE] mb-4" />
                <p className="text-[#400849] font-bold">Your cart is empty.</p>
                <button
                  onClick={() => setIsDrawerOpen(false)}
                  className="mt-4 px-6 py-2.5 bg-[#FF5A0A] text-white rounded-xl font-black hover:bg-[#E04D05] transition shadow-md"
                >
                  Start Shopping
                </button>
              </div>
            ) : (
              cart.items.map((item) => {
                const prod = item.product;
                if (!prod) return null;
                
                let price = prod.discountPrice > 0 ? prod.discountPrice : prod.price;
                let unit = prod.unit || 'unit';
                const variantId = item.variant;
                
                if (variantId && prod.variants && prod.variants.length > 0) {
                  const selectedVariant = prod.variants.find(v => v._id.toString() === variantId.toString());
                  if (selectedVariant) {
                    price = selectedVariant.discountPrice > 0 ? selectedVariant.discountPrice : selectedVariant.price;
                    unit = selectedVariant.unit || unit;
                  }
                }
                
                return (
                  <div key={`${prod._id}-${variantId || 'base'}`} className="pt-4 flex gap-4 items-center">
                    <img
                      src={prod.images?.[0] || 'https://via.placeholder.com/80'}
                      alt={prod.name}
                      className="w-16 h-16 object-cover rounded-xl border border-[#E7B0DE]"
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-bold text-[#400849] truncate">{prod.name}</h4>
                      <p className="text-xs text-[#400849]/70 mt-0.5 font-medium">
                        ₹{price} / {unit}
                      </p>
                      <div className="flex items-center gap-3 mt-2">
                        <div className="flex items-center border border-[#E7B0DE] rounded-lg overflow-hidden">
                          <button
                            onClick={() => updateQuantity(prod._id, item.quantity - 1, variantId)}
                            className="px-2.5 py-0.5 text-[#400849] hover:bg-[#F8EEF6] font-bold"
                          >
                            -
                          </button>
                          <span className="px-2.5 py-0.5 text-xs font-black text-[#400849]">{item.quantity}</span>
                          <button
                            onClick={() => updateQuantity(prod._id, item.quantity + 1, variantId)}
                            className="px-2.5 py-0.5 text-[#400849] hover:bg-[#F8EEF6] font-bold"
                          >
                            +
                          </button>
                        </div>
                        <button
                          onClick={() => removeFromCart(prod._id, variantId)}
                          className="text-rose-600 hover:text-rose-700 text-xs font-semibold flex items-center gap-1"
                        >
                          <FiTrash2 className="w-3.5 h-3.5" /> Remove
                        </button>
                      </div>
                    </div>
                    <div className="text-right font-black text-[#400849] text-sm">
                      ₹{price * item.quantity}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer Subtotal & Checkout */}
          {cart.items && cart.items.length > 0 && (
            <div className="p-4 border-t border-[#E7B0DE]/40 bg-[#F8EEF6] space-y-3">
              {cart.discountAmount > 0 && (
                <div className="flex justify-between text-xs text-[#FF5A0A] font-bold">
                  <span>Coupon Discount Applied</span>
                  <span>-₹{cart.discountAmount}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-black text-[#400849]">
                <span>Subtotal</span>
                <span>₹{cart.totalAmount}</span>
              </div>
              <p className="text-xs text-[#400849]/60">Taxes & shipping calculated at checkout.</p>
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/cart"
                  onClick={() => setIsDrawerOpen(false)}
                  className="w-full text-center py-2.5 px-4 border-2 border-[#400849] text-[#400849] font-bold rounded-xl hover:bg-white text-sm transition"
                >
                  View Full Cart
                </Link>
                <Link
                  to="/checkout"
                  onClick={() => setIsDrawerOpen(false)}
                  className="w-full text-center py-2.5 px-4 bg-[#FF5A0A] hover:bg-[#E04D05] text-white font-black rounded-xl text-sm flex items-center justify-center gap-1 shadow-md transition active:scale-95"
                >
                  Checkout <FiArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}