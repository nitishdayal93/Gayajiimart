import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import SEO from '../components/SEO';
import api from '../services/api';
import {
  FiMapPin,
  FiCreditCard,
  FiCheckCircle,
  FiPlus,
  FiTruck,
  FiShield,
  FiEdit2,
  FiTrash2,
  FiAlertTriangle,
  FiCheck,
  FiShoppingBag,
  FiArrowRight,
  FiInfo
} from 'react-icons/fi';

export default function CheckoutPage() {
  const { cart, fetchCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [orderNotes, setOrderNotes] = useState('');

  const [loading, setLoading] = useState(false);
  const [addressLoading, setAddressLoading] = useState(true);
  const [deliveryCheckLoading, setDeliveryCheckLoading] = useState(false);

  // Delivery check state
  const [deliveryInfo, setDeliveryInfo] = useState({
    checked: false,
    serviceable: false,
    deliveryCharge: 0,
    freeDeliveryAbove: 499,
    minimumOrderValue: 0,
    minOrderMet: true,
    message: '',
    estimatedDays: '1-2 Days',
    available: false,
    distanceKm: null
  });

  // Address Modal State
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [addrError, setAddrError] = useState('');
  const [addrSuccess, setAddrSuccess] = useState('');

  const [addrForm, setAddrForm] = useState({
    fullName: user?.name || '',
    phone: user?.mobile || '',
    pincode: '823001',
    addressLine: '',
    areaLandmark: '',
    city: 'Gaya',
    district: 'Gaya',
    state: 'Bihar',
    addressType: 'HOME',
    isDefault: false,
    latitude: '',
    longitude: ''
  });

  const [orderError, setOrderError] = useState('');

  const [rzpConfig, setRzpConfig] = useState({ isRazorpayEnabled: false, keyId: '' });

  const items = cart.items || [];
  const itemsSubtotal = cart.totalAmount + (cart.discountAmount || 0);
  const selectedAddress = addresses.find((a) => a._id === selectedAddressId);

  useEffect(() => {
    fetchAddresses();
    fetchRzpConfig();
  }, []);

  useEffect(() => {
    if (selectedAddress) {
      checkDeliveryArea(selectedAddress.pincode, selectedAddress.latitude, selectedAddress.longitude);
    }
  }, [selectedAddressId, itemsSubtotal]);

  const checkDeliveryArea = async (pincode, lat, lng) => {
    if (!pincode) return;
    try {
      setDeliveryCheckLoading(true);
      let url = `/delivery/check?pincode=${pincode}&cartTotal=${itemsSubtotal}`;
      if (lat && lng) {
        url += `&lat=${lat}&lng=${lng}`;
      }
      const res = await api.get(url);
      if (res.data.success) {
        setDeliveryInfo(res.data);
      }
    } catch (err) {
      setDeliveryInfo({
        checked: true,
        serviceable: false,
        deliveryCharge: 0,
        freeDeliveryAbove: 499,
        minimumOrderValue: 0,
        minOrderMet: false,
        message: err.response?.data?.message || 'Delivery check failed',
        estimatedDays: ''
      });
    } finally {
      setDeliveryCheckLoading(false);
    }
  };

  const fetchAddresses = async () => {
    try {
      setAddressLoading(true);
      const res = await api.get('/addresses');
      if (res.data.success) {
        const adds = res.data.addresses || [];
        setAddresses(adds);
        const defAddr = adds.find(a => a.isDefault);
        if (defAddr) {
          setSelectedAddressId(defAddr._id);
        } else if (adds.length > 0) {
          setSelectedAddressId(adds[0]._id);
        }
      }
    } catch (err) {
      console.error('Fetch addresses error:', err);
    } finally {
      setAddressLoading(false);
    }
  };

  const openNewAddressModal = () => {
    setEditingAddressId(null);
    setAddrError('');
    setAddrSuccess('');
    setAddrForm({
      fullName: user?.name || '',
      phone: user?.mobile || '',
      pincode: '823001',
      addressLine: '',
      areaLandmark: '',
      city: 'Gaya',
      district: 'Gaya',
      state: 'Bihar',
      addressType: 'HOME',
      isDefault: addresses.length === 0,
      latitude: '',
      longitude: ''
    });
    setShowAddressModal(true);
  };

  const openEditAddressModal = (addr, e) => {
    if (e) e.stopPropagation();
    setEditingAddressId(addr._id);
    setAddrError('');
    setAddrSuccess('');
    setAddrForm({
      fullName: addr.fullName,
      phone: addr.phone,
      pincode: addr.pincode,
      addressLine: addr.addressLine,
      areaLandmark: addr.areaLandmark,
      city: addr.city || 'Gaya',
      district: addr.district || 'Gaya',
      state: addr.state || 'Bihar',
      addressType: addr.addressType || 'HOME',
      isDefault: addr.isDefault || false,
      latitude: addr.latitude || '',
      longitude: addr.longitude || ''
    });
    setShowAddressModal(true);
  };

  const [locationLoading, setLocationLoading] = useState(false);

  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation) {
      setAddrError('Location services are not supported by this browser.');
      return;
    }

    setLocationLoading(true);
    setAddrError('');
    setAddrSuccess('');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        
        if (typeof lat === 'number' && typeof lng === 'number' && !isNaN(lat) && !isNaN(lng) && isFinite(lat) && isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
          setAddrForm((prev) => ({
            ...prev,
            latitude: lat,
            longitude: lng
          }));
          setAddrSuccess('Location detected successfully.');
        } else {
          setAddrError('Unable to detect your location. Please try again or enter your address manually.');
        }
        setLocationLoading(false);
      },
      (error) => {
        setLocationLoading(false);
        switch (error.code) {
          case error.PERMISSION_DENIED:
            setAddrError('Location permission was denied. Please allow location access or enter your address manually.');
            break;
          case error.POSITION_UNAVAILABLE:
            setAddrError('Unable to detect your location. Please try again or enter your address manually.');
            break;
          case error.TIMEOUT:
            setAddrError('Location request timed out. Please try again.');
            break;
          default:
            setAddrError('Unable to detect your location. Please try again or enter your address manually.');
            break;
        }
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    setAddrError('');
    setAddrSuccess('');
    if (!/^[6-9]\d{9}$/.test(String(addrForm.phone).trim())) return setAddrError('Please enter a valid 10-digit mobile number');
    if (!/^\d{6}$/.test(String(addrForm.pincode).trim())) return setAddrError('Please enter a valid 6-digit PIN code');

    try {
      if (editingAddressId) {
        const res = await api.put(`/addresses/${editingAddressId}`, addrForm);
        if (res.data.success) {
          await fetchAddresses();
          setShowAddressModal(false);
        }
      } else {
        const res = await api.post('/addresses', addrForm);
        if (res.data.success) {
          await fetchAddresses();
          setShowAddressModal(false);
        }
      }
    } catch (err) {
      setAddrError(err.response?.data?.message || 'Error saving address');
    }
  };

  const handleDeleteAddress = async (addrId, e) => {
    if (e) e.stopPropagation();
    if (!window.confirm('Delete this saved address?')) return;
    try {
      const res = await api.delete(`/addresses/${addrId}`);
      if (res.data.success) await fetchAddresses();
    } catch (err) {
      alert(err.response?.data?.message || 'Error deleting address');
    }
  };

  const handleSetDefaultAddress = async (addrId, e) => {
    if (e) e.stopPropagation();
    try {
      const res = await api.patch(`/addresses/${addrId}/default`);
      if (res.data.success) await fetchAddresses();
    } catch (err) {
      alert(err.response?.data?.message || 'Error setting default address');
    }
  };

  const fetchRzpConfig = async () => {
    try {
      const res = await api.get('/payments/config');
      if (res.data?.success) {
        setRzpConfig({
          isRazorpayEnabled: res.data.isRazorpayEnabled,
          keyId: res.data.keyId || ''
        });
      }
    } catch (err) {
      console.error('Fetch Razorpay config error:', err);
    }
  };

  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handlePlaceOrder = async () => {
    setOrderError('');
    if (!selectedAddressId) {
      return setOrderError('Please select or add a delivery address.');
    }

    if (!deliveryInfo.serviceable) {
      return setOrderError(`Delivery is not available at PIN code ${selectedAddress?.pincode}. Please select another address.`);
    }

    if (!deliveryInfo.minOrderMet) {
      return setOrderError(`Minimum order value required for delivery is ₹${deliveryInfo.minimumOrderValue}. Please add more items.`);
    }

    const proceedWithOrder = async (lat, lng) => {
      // ONLINE PAYMENT FLOW (RAZORPAY)
      if (paymentMethod === 'RAZORPAY') {
        if (!rzpConfig.isRazorpayEnabled) {
          setLoading(false);
          return setOrderError('Online Payment via Razorpay is not configured on the backend server. Please select Cash on Delivery (COD).');
        }

        try {
          setLoading(true);
          // Step 1: Create Order on Backend
          const orderRes = await api.post('/orders', {
            addressId: selectedAddressId,
            paymentMethod: 'RAZORPAY',
            notes: orderNotes,
            ...(lat && lng ? { latitude: lat, longitude: lng } : {})
          });

        if (!orderRes.data.success || !orderRes.data.order) {
          throw new Error(orderRes.data.message || 'Failed to create order');
        }

        const newOrder = orderRes.data.order;

        // Step 2: Request Razorpay Order from Backend
        const rzpOrderRes = await api.post('/payments/razorpay/order', { orderId: newOrder._id });

        if (!rzpOrderRes.data.success) {
          throw new Error(rzpOrderRes.data.message || 'Failed to initialize payment gateway');
        }

        const { keyId, amount, currency, razorpayOrderId } = rzpOrderRes.data;

        // Step 3: Load Razorpay SDK Script
        const isScriptLoaded = await loadRazorpayScript();
        if (!isScriptLoaded) {
          throw new Error('Failed to load Razorpay Payment SDK. Please check your internet connection.');
        }

        // Step 4: Open Razorpay Checkout Modal
        const options = {
          key: keyId,
          amount,
          currency,
          name: 'Gaya Jii Mart',
          description: `Order #${newOrder.orderId}`,
          order_id: razorpayOrderId,
          prefill: {
            name: selectedAddress.fullName || user?.name || '',
            contact: selectedAddress.phone || user?.mobile || '',
            email: user?.email || ''
          },
          theme: {
            color: '#059669'
          },
          handler: async function (response) {
            try {
              const verifyRes = await api.post('/payments/razorpay/verify', {
                orderId: newOrder._id,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature
              });

              if (verifyRes.data.success) {
                await fetchCart();
                navigate(`/order-success/${newOrder._id}`);
              } else {
                setOrderError(verifyRes.data.message || 'Payment verification failed');
                setLoading(false);
              }
            } catch (vErr) {
              console.error('Razorpay verification error:', vErr);
              setOrderError(vErr.response?.data?.message || 'Payment verification failed on server');
              setLoading(false);
            }
          },
          modal: {
            ondismiss: function () {
              setOrderError('Payment window was closed. Your order was created as Pending Payment. You can manage or pay for it in My Orders.');
              setLoading(false);
            }
          }
        };

        const rzp = new window.Razorpay(options);
        rzp.on('payment.failed', function (resp) {
          setOrderError(`Payment failed: ${resp.error?.description || 'Transaction unsuccessful'}`);
          setLoading(false);
        });

        rzp.open();
      } catch (err) {
        console.error('Online Payment error:', err);
        setOrderError(err.response?.data?.message || err.message || 'Online payment initialization failed. Please try again or use COD.');
        setLoading(false);
      }
      return;
    }

    // CASH ON DELIVERY (COD) FLOW
    try {
      setLoading(true);
      const res = await api.post('/orders', {
        addressId: selectedAddressId,
        paymentMethod: 'COD',
        notes: orderNotes,
        ...(lat && lng ? { latitude: lat, longitude: lng } : {})
      });

      if (res.data.success) {
        await fetchCart();
        navigate(`/order-success/${res.data.order._id}`);
      }
    } catch (err) {
      console.error('Place order error:', err);
      setOrderError(err.response?.data?.message || 'Failed to place order. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (navigator.geolocation) {
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        proceedWithOrder(position.coords.latitude, position.coords.longitude);
      },
      (error) => {
        console.warn('Geolocation failed or denied during order placement:', error);
        proceedWithOrder();
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  } else {
    proceedWithOrder();
  }
};

  const discountAmount = cart.discountAmount || 0;
  const finalDeliveryCharge = deliveryInfo.serviceable ? deliveryInfo.deliveryCharge : 0;
  const finalPayable = Math.max(0, itemsSubtotal - discountAmount + finalDeliveryCharge);

  if (items.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
        <SEO title="Checkout - Gaya Jii Mart" noindex={true} />
        <div className="bg-white border border-gray-100 rounded-3xl p-12 shadow-xs">
          <FiShoppingBag className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-800">Your cart is empty</h2>
          <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
            Add items to your cart before proceeding to checkout.
          </p>
          <Link
            to="/shop"
            className="mt-6 inline-flex items-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl shadow-md transition"
          >
            Explore Products <FiArrowRight />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <SEO title="Checkout - Gaya Jii Mart" noindex={true} />

      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900">Checkout</h1>
        <p className="text-xs text-gray-500 mt-1">Complete your order with Cash on Delivery or Secure Online Payment in Gaya, Bihar.</p>
      </div>

      {orderError && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center gap-3 text-xs font-bold text-rose-800 shadow-xs">
          <FiAlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
          <p className="flex-1">{orderError}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Cols: Delivery Address & Payment Method */}
        <div className="lg:col-span-2 space-y-6">
          {/* Step 1: Select Delivery Address */}
          <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-gray-900 flex items-center gap-2">
                <FiMapPin className="text-emerald-600" /> 1. Select Delivery Address
              </h2>
              <button
                onClick={openNewAddressModal}
                className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold rounded-xl transition flex items-center gap-1 border border-emerald-200"
              >
                <FiPlus /> Add New Address
              </button>
            </div>

            {addressLoading ? (
              <div className="py-8 text-center text-xs text-gray-400">Loading saved addresses...</div>
            ) : addresses.length === 0 ? (
              <div className="p-6 bg-amber-50 rounded-2xl border border-amber-200 text-xs text-amber-900 space-y-2 text-center">
                <FiMapPin className="w-8 h-8 text-amber-600 mx-auto" />
                <p className="font-bold">No delivery address saved yet.</p>
                <p className="text-[11px] text-amber-700">Please click "Add New Address" above to enter your delivery location.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {addresses.map((a) => {
                  const isSelected = selectedAddressId === a._id;
                  return (
                    <div
                      key={a._id}
                      onClick={() => setSelectedAddressId(a._id)}
                      className={`p-4 rounded-2xl border-2 cursor-pointer transition relative flex flex-col justify-between space-y-3 ${
                        isSelected
                          ? 'border-emerald-600 bg-emerald-50/40 shadow-xs'
                          : 'border-gray-200 hover:border-gray-300 bg-white'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <input
                              type="radio"
                              name="selectedAddress"
                              checked={isSelected}
                              onChange={() => setSelectedAddressId(a._id)}
                              className="text-emerald-600 focus:ring-emerald-500"
                            />
                            <span className="font-extrabold text-xs text-gray-900">{a.fullName}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            {a.isDefault && (
                              <span className="text-[10px] font-bold bg-emerald-600 text-white px-2 py-0.5 rounded-full">
                                Default
                              </span>
                            )}
                            <span className="text-[10px] font-bold bg-gray-100 text-gray-700 px-2 py-0.5 rounded">
                              {a.addressType}
                            </span>
                          </div>
                        </div>

                        <p className="text-xs text-gray-600 mt-2 leading-relaxed">
                          {a.addressLine}, {a.areaLandmark}, {a.city}, {a.district || 'Gaya'}, {a.state} -{' '}
                          <strong className="text-gray-900 font-bold">{a.pincode}</strong>
                        </p>
                        <p className="text-xs font-semibold text-gray-800 mt-1">Mobile: {a.phone}</p>
                      </div>

                      {/* Action buttons on Address Card */}
                      <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-[11px]">
                        {!a.isDefault ? (
                          <button
                            onClick={(e) => handleSetDefaultAddress(a._id, e)}
                            className="text-gray-500 hover:text-emerald-700 font-semibold"
                          >
                            Set Default
                          </button>
                        ) : (
                          <span className="text-emerald-700 font-bold flex items-center gap-0.5">
                            <FiCheck className="w-3 h-3" /> Selected Default
                          </span>
                        )}
                        <div className="flex items-center gap-3">
                          <button
                            onClick={(e) => openEditAddressModal(a, e)}
                            className="text-emerald-600 hover:text-emerald-800 font-bold flex items-center gap-0.5"
                          >
                            <FiEdit2 className="w-3 h-3" /> Edit
                          </button>
                          <button
                            onClick={(e) => handleDeleteAddress(a._id, e)}
                            className="text-rose-500 hover:text-rose-700 font-bold flex items-center gap-0.5"
                          >
                            <FiTrash2 className="w-3 h-3" /> Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Delivery Serviceability Banner */}
            {selectedAddress && (
              <div className="mt-4 pt-4 border-t border-gray-100">
                {deliveryCheckLoading ? (
                  <div className="p-3 bg-gray-50 rounded-2xl text-xs text-gray-500 animate-pulse flex items-center gap-2">
                    <FiInfo className="w-4 h-4 text-emerald-600" /> Checking pincode {selectedAddress.pincode} serviceability...
                  </div>
                ) : deliveryInfo.serviceable ? (
                  <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs text-emerald-900 space-y-1">
                    <div className="flex items-center justify-between font-bold text-emerald-800">
                      <span className="flex items-center gap-1.5 text-sm">
                        <FiCheckCircle className="w-4 h-4 text-emerald-600" /> Serviceable Location (PIN {selectedAddress.pincode})
                      </span>
                      <span className="bg-emerald-600 text-white text-[10px] px-2 py-0.5 rounded-full">
                        Est. {deliveryInfo.estimatedDays}
                      </span>
                    </div>
                    <p className="text-emerald-700">
                      {deliveryInfo.deliveryCharge === 0 ? (
                        <strong>🎉 FREE Delivery applied! (Orders above ₹{deliveryInfo.freeDeliveryAbove})</strong>
                      ) : (
                        `Standard Delivery Charge: ₹${deliveryInfo.deliveryCharge} (Free delivery on orders above ₹${deliveryInfo.freeDeliveryAbove})`
                      )}
                    </p>
                    {deliveryInfo.distanceKm !== null && deliveryInfo.distanceKm !== undefined && (
                      <p className="text-emerald-800 font-medium mt-1">
                        📍 Distance from Gaya Jii Mart: {deliveryInfo.distanceKm} km
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-900 space-y-1">
                    <div className="flex items-center gap-1.5 font-bold text-rose-800 text-sm">
                      <FiAlertTriangle className="w-4 h-4 text-rose-600" /> Non-Serviceable PIN Code ({selectedAddress.pincode})
                    </div>
                    <p className="text-rose-700">
                      {deliveryInfo.message || `Delivery is currently unavailable at PIN code ${selectedAddress.pincode}. Please select another address.`}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Step 2: Select Payment Method */}
          <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-xs space-y-4">
            <h2 className="text-base font-extrabold text-gray-900 flex items-center gap-2">
              <FiCreditCard className="text-emerald-600" /> 2. Select Payment Method
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Cash on Delivery */}
              <div
                onClick={() => setPaymentMethod('COD')}
                className={`p-4 rounded-2xl border-2 cursor-pointer transition ${
                  paymentMethod === 'COD' ? 'border-emerald-600 bg-emerald-50/50 shadow-xs' : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-extrabold text-sm shrink-0">
                    <FiTruck className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-xs text-gray-900 flex items-center gap-1.5">
                      Cash on Delivery (COD) {paymentMethod === 'COD' && <FiCheckCircle className="text-emerald-600 w-3.5 h-3.5" />}
                    </h4>
                    <p className="text-[10px] text-gray-500 mt-0.5">Pay cash when your order reaches your doorstep in Gaya.</p>
                  </div>
                </div>
              </div>

              {/* Razorpay Online Payment */}
              <div
                onClick={() => setPaymentMethod('RAZORPAY')}
                className={`p-4 rounded-2xl border-2 cursor-pointer transition relative ${
                  paymentMethod === 'RAZORPAY'
                    ? 'border-purple-600 bg-purple-50/50 shadow-xs'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-extrabold text-sm shrink-0">
                    <FiShield className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-bold text-xs text-gray-900 flex items-center gap-1">
                      Online Payment (UPI/Cards){' '}
                      {paymentMethod === 'RAZORPAY' && <FiCheckCircle className="text-purple-600 w-3.5 h-3.5" />}
                    </h4>
                    <p className="text-[10px] text-gray-500 mt-0.5">Pay securely via Razorpay UPI, GPay, PhonePe, Cards & NetBanking.</p>
                    {!rzpConfig.isRazorpayEnabled && (
                      <span className="inline-block text-[9px] font-bold text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded mt-1">
                        Gateway Not Configured
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Warning if Razorpay selected but unconfigured */}
            {paymentMethod === 'RAZORPAY' && !rzpConfig.isRazorpayEnabled && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-center gap-2">
                <FiInfo className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  Razorpay live/test credentials are not configured on this server. Please choose <strong>Cash on Delivery (COD)</strong> to complete your order.
                </span>
              </div>
            )}

            {/* Delivery Instructions / Order Notes */}
            <div className="pt-2">
              <label className="block text-xs font-bold text-gray-700 mb-1">Delivery Instructions / Notes (Optional)</label>
              <textarea
                rows="2"
                placeholder="E.g. Please ring the doorbell or leave near main gate..."
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs focus:outline-none focus:border-emerald-600"
              />
            </div>
          </div>
        </div>


        {/* Right Col: Order Summary & Bill Breakdown */}
        <div className="space-y-6">
          <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-xs space-y-4">
            <h3 className="font-bold text-base text-gray-900 border-b border-gray-100 pb-3 flex items-center justify-between">
              <span>Order Summary</span>
              <span className="text-xs text-gray-500 font-semibold">{items.length} {items.length === 1 ? 'item' : 'items'}</span>
            </h3>

            {/* Product Items Breakdown */}
            <div className="space-y-3 max-h-56 overflow-y-auto pr-1 divide-y divide-gray-100">
              {items.map((item) => {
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
                  <div key={`${prod._id}-${variantId || 'base'}`} className="pt-3 first:pt-0 flex items-center justify-between text-xs gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={prod.images?.[0] || 'https://via.placeholder.com/60'}
                        alt={prod.name}
                        className="w-10 h-10 object-cover rounded-lg border border-gray-200 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-bold text-gray-900 truncate max-w-[140px] sm:max-w-[170px]">{prod.name}</p>
                        <p className="text-[10px] text-gray-500">
                          ₹{price} x {item.quantity} {unit ? `(${unit})` : ''}
                        </p>
                      </div>
                    </div>
                    <span className="font-extrabold text-gray-900 shrink-0">₹{price * item.quantity}</span>
                  </div>
                );
              })}
            </div>

            {/* Bill Details */}
            <div className="pt-3 border-t border-gray-100 space-y-2 text-xs text-gray-600">
              <div className="flex justify-between">
                <span>Items Subtotal</span>
                <span className="font-bold text-gray-900">₹{itemsSubtotal}</span>
              </div>

              {cart.couponCode && (
                <div className="flex justify-between text-emerald-600 font-bold">
                  <span>Coupon Discount ({cart.couponCode})</span>
                  <span>-₹{discountAmount}</span>
                </div>
              )}

              <div className="flex justify-between items-center">
                <span>Delivery Charge</span>
                <span>
                  {!deliveryInfo.serviceable ? (
                    <span className="text-gray-400">N/A</span>
                  ) : finalDeliveryCharge === 0 ? (
                    <strong className="text-emerald-600">FREE</strong>
                  ) : (
                    `₹${finalDeliveryCharge}`
                  )}
                </span>
              </div>
            </div>

            {/* Total Payable Amount */}
            <div className="pt-3 border-t border-gray-100 flex justify-between items-baseline font-extrabold text-base text-gray-900">
              <span>Final Payable</span>
              <span className="text-xl text-emerald-600">₹{finalPayable}</span>
            </div>

            {/* Place Order Button */}
            <button
              onClick={handlePlaceOrder}
              disabled={loading || !selectedAddressId || !deliveryInfo.serviceable || !deliveryInfo.minOrderMet}
              className={`w-full py-4 text-white font-extrabold text-sm rounded-2xl shadow-lg transition flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
                paymentMethod === 'RAZORPAY'
                  ? 'bg-purple-600 hover:bg-purple-700 disabled:hover:bg-purple-600'
                  : 'bg-emerald-600 hover:bg-emerald-700 disabled:hover:bg-emerald-600'
              }`}
            >
              {loading ? (
                <span>{paymentMethod === 'RAZORPAY' ? 'Processing Gateway...' : 'Placing Your Order...'}</span>
              ) : (
                <span>
                  {paymentMethod === 'RAZORPAY'
                    ? `Proceed to Pay Online — ₹${finalPayable}`
                    : `Place Order (COD) — ₹${finalPayable}`}
                </span>
              )}
            </button>

            <p className="text-[10px] text-gray-400 text-center">
              By placing this order, you agree to Gaya Jii Mart terms & return policies.
            </p>
          </div>
        </div>
      </div>

      {/* Add / Edit Address Modal */}
      {showAddressModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 relative shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-extrabold text-gray-900 border-b border-gray-100 pb-3">
              {editingAddressId ? 'Edit Delivery Address' : 'Add New Delivery Address'}
            </h3>

            {addrError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-bold text-rose-700">
                {addrError}
              </div>
            )}

            {addrSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-700">
                {addrSuccess}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleGetCurrentLocation}
                disabled={locationLoading}
                className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg text-xs font-bold transition disabled:opacity-50"
              >
                {locationLoading ? 'Getting location...' : '📍 Use Current Location'}
              </button>
            </div>

            <form onSubmit={handleSaveAddress} className="space-y-3 text-xs">
              <div>
                <label className="font-bold block mb-1 text-gray-700">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rahul Kumar"
                  value={addrForm.fullName}
                  onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="font-bold block mb-1 text-gray-700">Mobile Number (10 Digits) *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 9876543210"
                  value={addrForm.phone}
                  onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold block mb-1 text-gray-700">PIN Code (6 Digits) *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 823001"
                    value={addrForm.pincode}
                    onChange={(e) => setAddrForm({ ...addrForm, pincode: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:outline-none focus:border-emerald-600 font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="font-bold block mb-1 text-gray-700">Address Type *</label>
                  <select
                    value={addrForm.addressType}
                    onChange={(e) => setAddrForm({ ...addrForm, addressType: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:outline-none focus:border-emerald-600 font-bold"
                  >
                    <option value="HOME">Home</option>
                    <option value="WORK">Work</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold block mb-1 text-gray-700">Flat / House No. / Building *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Flat 302, Sai Apartment"
                  value={addrForm.addressLine}
                  onChange={(e) => setAddrForm({ ...addrForm, addressLine: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="font-bold block mb-1 text-gray-700">Area / Street / Landmark *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Near Tower Chowk, AP Colony"
                  value={addrForm.areaLandmark}
                  onChange={(e) => setAddrForm({ ...addrForm, areaLandmark: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="font-bold block mb-1 text-gray-700">City</label>
                  <input
                    type="text"
                    value={addrForm.city}
                    onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1 text-gray-700">District</label>
                  <input
                    type="text"
                    value={addrForm.district}
                    onChange={(e) => setAddrForm({ ...addrForm, district: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1 text-gray-700">State</label>
                  <input
                    type="text"
                    value={addrForm.state}
                    onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center gap-2">
                <input
                  type="checkbox"
                  id="isDefaultCheck"
                  checked={addrForm.isDefault}
                  onChange={(e) => setAddrForm({ ...addrForm, isDefault: e.target.checked })}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <label htmlFor="isDefaultCheck" className="font-bold text-gray-700">
                  Set as my default delivery address
                </label>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddressModal(false)}
                  className="w-1/2 py-3 border border-gray-300 rounded-xl font-bold hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-1/2 py-3 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition"
                >
                  {editingAddressId ? 'Update Address' : 'Save Address'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
