import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import SEO from '../components/SEO';
import api from '../services/api';
import { FiCheckCircle, FiPackage, FiTruck, FiArrowRight, FiMapPin, FiCreditCard } from 'react-icons/fi';

export default function OrderSuccessPage() {
  const { id: paramId, orderId } = useParams();
  const targetId = orderId || paramId;
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!targetId) return;
    api.get(`/orders/${targetId}`)
      .then((res) => {
        if (res.data.success) {
          setOrder(res.data.order);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [targetId]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 animate-pulse">
        <div className="bg-white rounded-3xl border border-gray-100 p-8 sm:p-12 space-y-5">
          <div className="w-20 h-20 bg-gray-100 rounded-full mx-auto"></div>
          <div className="w-56 h-7 bg-gray-200 rounded-xl mx-auto"></div>
          <div className="w-80 max-w-full h-4 bg-gray-100 rounded-md mx-auto"></div>
          <div className="h-28 bg-gray-50 rounded-2xl"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <SEO title="Order Confirmed - Gaya Jii Mart" noindex={true} />

      <div className="bg-white rounded-3xl border border-gray-100 p-6 sm:p-12 text-center shadow-lg space-y-6">
        <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
          <FiCheckCircle className="w-12 h-12" />
        </div>

        <div>
          <span className="text-xs font-bold text-emerald-600 uppercase tracking-widest">Order Confirmed</span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 mt-1">
            Thank You for Shopping with Gaya Jii Mart!
          </h1>
          <p className="text-xs text-gray-500 mt-2">
            Order ID: <strong className="text-gray-900 font-mono">#{order?.orderId || targetId}</strong>
            {order?.createdAt && (
              <span className="ml-2 text-gray-400">
                • Placed on {new Date(order.createdAt).toLocaleDateString()}
              </span>
            )}
          </p>
        </div>

        {/* Details Card */}
        {order && (
          <div className="bg-gray-50 rounded-2xl p-6 text-left space-y-4 text-xs border border-gray-100">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-b border-gray-200 pb-4">
              <div>
                <p className="text-gray-500 font-bold flex items-center gap-1">
                  <FiMapPin className="text-emerald-600" /> Deliver to:
                </p>
                <p className="font-extrabold text-gray-900 mt-1">{order.shippingAddress?.fullName}</p>
                <p className="text-gray-600 leading-relaxed">
                  {order.shippingAddress?.addressLine}, {order.shippingAddress?.areaLandmark}, {order.shippingAddress?.city || 'Gaya'} - {order.shippingAddress?.pincode}
                </p>
                <p className="text-gray-600 font-semibold mt-0.5">Mobile: {order.shippingAddress?.phone}</p>
              </div>

              <div className="sm:text-right space-y-1">
                <p className="text-gray-500 font-bold flex items-center sm:justify-end gap-1">
                  <FiCreditCard className="text-emerald-600" /> Payment Summary:
                </p>
                <div className="flex items-center sm:justify-end gap-2 mt-1">
                  <span className="font-extrabold text-gray-900">{order.paymentMethod}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${order.paymentStatus === 'Paid'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                      }`}
                  >
                    {order.paymentStatus}
                  </span>
                </div>
                <p className="font-extrabold text-emerald-600 text-lg">₹{order.totalAmount}</p>
              </div>
            </div>

            {/* Items Summary */}
            <div className="space-y-3">
              <p className="font-bold text-gray-800">Items Ordered ({order.orderItems?.length})</p>
              <div className="space-y-2 divide-y divide-gray-200/60 max-h-48 overflow-y-auto pr-1">
                {order.orderItems?.map((item, i) => (
                  <div key={i} className="pt-2 first:pt-0 flex items-center justify-between text-gray-800">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={item.image || 'https://via.placeholder.com/40'}
                        alt={item.name}
                        className="w-9 h-9 object-cover rounded-lg border border-gray-200 shrink-0"
                      />
                      <div>
                        <p className="font-bold text-gray-900">{item.name}</p>
                        <p className="text-[10px] text-gray-500">
                          ₹{item.price} x {item.quantity}
                        </p>
                      </div>
                    </div>
                    <span className="font-extrabold text-gray-900">₹{item.price * item.quantity}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Financial Totals */}
            <div className="pt-3 border-t border-gray-200 space-y-1 text-gray-600">
              <div className="flex justify-between">
                <span>Items Subtotal</span>
                <span className="font-semibold text-gray-900">₹{order.itemsPrice}</span>
              </div>
              <div className="flex justify-between">
                <span>Delivery Charge</span>
                <span>{order.deliveryCharge === 0 ? <strong className="text-emerald-600">FREE</strong> : `₹${order.deliveryCharge}`}</span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600 font-bold">
                  <span>Discount</span>
                  <span>-₹{order.discountAmount}</span>
                </div>
              )}
              <div className="flex justify-between font-extrabold text-sm text-gray-900 pt-1 border-t border-gray-200">
                <span>Total Amount</span>
                <span className="text-emerald-600">₹{order.totalAmount}</span>
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 pt-4 justify-center">
          <Link
            to={`/orders/${order?._id || targetId}`}
            className="px-6 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2"
          >
            <FiTruck className="w-4 h-4" /> Track Order Status
          </Link>
          <Link
            to="/shop"
            className="px-6 py-3.5 border border-gray-300 text-gray-700 hover:bg-gray-50 font-bold text-xs rounded-xl transition flex items-center justify-center gap-1.5"
          >
            Continue Shopping <FiArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}

