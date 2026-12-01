import Order from '../models/order.model.js';
import User from '../models/user.model.js';
import Payment from '../models/payment.model.js';
import Cart from '../models/cart.model.js';
import Product from '../models/product.model.js';
import Coupon from '../models/coupon.model.js';
import Address from '../models/address.model.js';
import DeliveryArea from '../models/deliveryArea.model.js';
import Notification from '../models/notification.model.js';
import StockMovement from '../models/stockMovement.model.js';
import AuditLog from '../models/auditLog.model.js';
import StoreSettings from '../models/setting.model.js';
import { checkDeliveryAvailability } from '../services/delivery.service.js';
import { createNotification, createAdminNotification } from '../services/notification.service.js';
import { emitToAdmin, emitToUser } from '../services/socket.service.js';
import mongoose from 'mongoose';

// Customer Order Creation & List
export const createOrder = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { addressId, paymentMethod = 'COD', notes = '', latitude, longitude } = req.body;

    // Check Store Operating Settings
    const storeSettings = await StoreSettings.getSingletonSettings();
    if (storeSettings.store.storeStatus === 'CLOSED') {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({
        success: false,
        message: storeSettings.store.closedMessage || 'Our online store is currently closed for orders. Please check back soon!'
      });
    }

    const address = await Address.findOne({ _id: addressId, user: req.user._id }).session(session);
    if (!address) {
      await session.abortTransaction();
      session.endSession();
      return res.status(404).json({ success: false, message: 'Delivery address not found' });
    }

    if (latitude !== undefined && longitude !== undefined) {
      address.latitude = Number(latitude);
      address.longitude = Number(longitude);
      await address.save({ session });
    }

    const cart = await Cart.findOne({ user: req.user._id }).populate('items.product').session(session);
    if (!cart || cart.items.length === 0) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ success: false, message: 'Your cart is empty' });
    }

    // Pre-generate unique formatted order ID for atomic traceability
    const formattedOrderId = `GJM-${Date.now().toString().slice(-6)}-${Math.floor(1000 + Math.random() * 9000)}`;

    // Stock & product validation
    const orderItems = [];
    let itemsPrice = 0;

    // Arrays to collect post-transaction notifications
    const outOfStockAlerts = [];
    const lowStockAlerts = [];

    for (const item of cart.items) {
      // First, get basic product info for prices and names without holding a lock
      const baseProduct = await Product.findById(item.product._id).session(session);
      if (!baseProduct || baseProduct.status !== 'active') {
        throw new Error(`Product ${item.product?.name || 'Item'} is no longer available`);
      }
      
      let effectivePrice = baseProduct.discountPrice > 0 ? baseProduct.discountPrice : baseProduct.price;
      let nameToSave = baseProduct.name;
      let skuSnapshot = baseProduct.sku;
      let variantUnit = '';
      let isVariant = false;

      if (item.variant && baseProduct.variants && baseProduct.variants.length > 0) {
        const variantObj = baseProduct.variants.find(v => v._id.toString() === item.variant.toString());
        if (!variantObj || variantObj.status === 'inactive' || variantObj.isActive === false) {
          throw new Error(`Variant for "${baseProduct.name}" is currently inactive or unavailable`);
        }
        effectivePrice = variantObj.discountPrice > 0 ? variantObj.discountPrice : variantObj.price;
        nameToSave = `${baseProduct.name} (${variantObj.unit})`;
        skuSnapshot = variantObj.sku || baseProduct.sku;
        variantUnit = variantObj.unit;
        isVariant = true;
      }

      // Atomic Stock Deduction
      let updatedProd;
      if (isVariant) {
        // Atomic deduction requiring sufficient variant stock AND sufficient product total stock
        // while guarding against inactive variants and negative stock
        updatedProd = await Product.findOneAndUpdate(
          { 
            _id: baseProduct._id, 
            status: 'active',
            stockQuantity: { $gte: item.quantity },
            variants: {
              $elemMatch: {
                _id: item.variant,
                status: { $ne: 'inactive' },
                isActive: { $ne: false },
                stockQuantity: { $gte: item.quantity }
              }
            }
          },
          {
            $inc: { 
              stockQuantity: -item.quantity,
              'variants.$.stockQuantity': -item.quantity 
            }
          },
          { new: true, session }
        );
      } else {
        updatedProd = await Product.findOneAndUpdate(
          { 
            _id: baseProduct._id, 
            status: 'active', 
            stockQuantity: { $gte: item.quantity } 
          },
          { 
            $inc: { stockQuantity: -item.quantity } 
          },
          { new: true, session }
        );
      }

      if (!updatedProd) {
        throw new Error(`Some items became unavailable while placing your order. Please refresh your cart and try again. (Insufficient stock for ${nameToSave})`);
      }

      itemsPrice += effectivePrice * item.quantity;

      orderItems.push({
        product: updatedProd._id,
        variant: isVariant ? item.variant : null,
        sku: skuSnapshot,
        unit: isVariant ? variantUnit : (baseProduct.unit || ''),
        name: nameToSave,
        image: updatedProd.images[0] || '',
        price: effectivePrice,
        quantity: item.quantity
      });

      // Calculate previous and new stock for StockMovement
      let prevStock;
      let newStock;
      
      if (isVariant) {
        const updatedVariant = updatedProd.variants.find(v => v._id.toString() === item.variant.toString());
        newStock = updatedVariant.stockQuantity;
        prevStock = newStock + item.quantity;
      } else {
        newStock = updatedProd.stockQuantity;
        prevStock = newStock + item.quantity;
      }

      await StockMovement.create([{
        product: updatedProd._id,
        variant: isVariant ? item.variant : null,
        orderId: formattedOrderId,
        productNameSnapshot: nameToSave,
        skuSnapshot: skuSnapshot,
        type: 'stock_out',
        quantity: item.quantity,
        previousStock: prevStock,
        newStock: newStock,
        reason: `Customer Order #${formattedOrderId}`,
        performedBy: req.user._id,
        performedByName: req.user.name || 'Customer',
        performedByEmail: req.user.email || ''
      }], { session });

      // Determine if notifications are needed
      if (newStock === 0 && prevStock > 0) {
        outOfStockAlerts.push({ prod: updatedProd, nameSnapshot: nameToSave, skuSnapshot: skuSnapshot });
      } else if (newStock <= (updatedProd.lowStockThreshold || 5) && prevStock > (updatedProd.lowStockThreshold || 5)) {
        lowStockAlerts.push({ prod: updatedProd, nameSnapshot: nameToSave, newStock: newStock });
      }
    }

    // Check Minimum Order Amount limit
    if (storeSettings.store.minimumOrderAmount > 0 && itemsPrice < storeSettings.store.minimumOrderAmount) {
      throw new Error(`Minimum order amount required is ₹${storeSettings.store.minimumOrderAmount}. Current items total: ₹${itemsPrice}`);
    }

    // Calculate delivery charge & validate serviceability via delivery service
    const deliveryCheck = await checkDeliveryAvailability({
      pincode: address.pincode,
      orderAmount: itemsPrice,
      lat: address.latitude,
      lng: address.longitude
    });

    if (!deliveryCheck.serviceable) {
      throw new Error(deliveryCheck.message || `Delivery currently unavailable at PIN code ${address.pincode}`);
    }

    if (!deliveryCheck.minOrderMet) {
      throw new Error(`Minimum order value of ₹${deliveryCheck.minimumOrderValue} required for delivery to PIN code ${address.pincode}`);
    }

    const deliveryCharge = deliveryCheck.deliveryCharge;

    const discountAmount = cart.discountAmount || 0;
    const totalAmount = Math.max(0, itemsPrice + deliveryCharge - discountAmount);

    const orderArr = await Order.create([{
      orderId: formattedOrderId,
      user: req.user._id,
      orderItems,
      shippingAddress: {
        fullName: address.fullName,
        phone: address.phone,
        pincode: address.pincode,
        addressLine: address.addressLine,
        areaLandmark: address.areaLandmark,
        city: address.city,
        state: address.state,
        latitude: address.latitude,
        longitude: address.longitude
      },
      paymentMethod,
      paymentStatus: 'Pending',
      orderStatus: 'Confirmed',
      itemsPrice,
      deliveryCharge,
      discountAmount,
      totalAmount,
      couponCode: cart.couponCode || '',
      notes,
      trackingHistory: [
        {
          status: 'Order Placed',
          note: 'Your order has been placed successfully.',
          timestamp: new Date()
        },
        {
          status: 'Confirmed',
          note: 'Order confirmed by Gaya Jii Mart.',
          timestamp: new Date()
        }
      ]
    }], { session });
    
    const order = orderArr[0];

    // Link created Order _id to Stock Movements
    await StockMovement.updateMany(
      { orderId: formattedOrderId },
      { $set: { order: order._id } },
      { session }
    );

    // Create corresponding Payment record for order
    await Payment.create([{
      transactionId: paymentMethod === 'COD' ? `COD-${order.orderId}` : `TXN-PENDING-${order.orderId}`,
      order: order._id,
      user: req.user._id,
      amount: totalAmount,
      currency: 'INR',
      paymentMethod,
      paymentStatus: 'Pending',
      captured: false
    }], { session });

    // Increment coupon timesUsed if a valid coupon was applied
    if (cart.couponCode) {
      await Coupon.updateOne(
        { code: cart.couponCode.toUpperCase() }, 
        { $inc: { timesUsed: 1 } },
        { session }
      );
    }

    // Clear cart
    cart.items = [];
    cart.couponCode = '';
    cart.discountAmount = 0;
    cart.totalAmount = 0;
    await cart.save({ session });

    // Commit the transaction
    await session.commitTransaction();
    session.endSession();

    // =============== POST-TRANSACTION SIDE EFFECTS ===============

    // Trigger Notifications & Sockets after successful commit
    for (const alert of outOfStockAlerts) {
      await createAdminNotification({
        recipientRole: 'PRODUCT_MANAGER',
        type: 'OUT_OF_STOCK',
        title: 'Product Out of Stock!',
        message: `Product "${alert.nameSnapshot}" (SKU: ${alert.skuSnapshot}) is now OUT OF STOCK!`,
        link: '/admin/products',
        entityType: 'PRODUCT',
        entityId: alert.prod._id,
        priority: 'CRITICAL'
      }).catch(err => console.error("Notification Error:", err));
    }

    for (const alert of lowStockAlerts) {
      await createAdminNotification({
        recipientRole: 'PRODUCT_MANAGER',
        type: 'LOW_STOCK',
        title: 'Low Stock Alert',
        message: `Product "${alert.nameSnapshot}" is running low on stock (Remaining: ${alert.newStock}).`,
        link: '/admin/products',
        entityType: 'PRODUCT',
        entityId: alert.prod._id,
        priority: 'HIGH'
      }).catch(err => console.error("Notification Error:", err));
    }

    await createNotification({
      recipient: req.user._id,
      recipientRole: 'USER',
      type: 'ORDER_CREATED',
      title: 'Order Confirmed!',
      message: `Your order #${order.orderId} of ₹${totalAmount} has been placed successfully.`,
      link: `/account/orders/${order._id}`,
      entityType: 'ORDER',
      entityId: order._id,
      priority: 'NORMAL'
    }).catch(err => console.error("Notification Error:", err));

    await createAdminNotification({
      recipientRole: 'ORDER_MANAGER',
      type: 'ORDER_CREATED',
      title: 'New Order Received',
      message: `New order #${order.orderId} placed by ${address.fullName} for ₹${totalAmount}.`,
      link: `/admin/orders/${order._id}`,
      entityType: 'ORDER',
      entityId: order._id,
      priority: 'HIGH'
    }).catch(err => console.error("Notification Error:", err));

    // Socket broadcasts
    try {
      emitToUser(req.user._id.toString(), 'order_update', { orderId: order.orderId, status: 'Confirmed' });
      emitToAdmin('new_order_alert', { orderId: order.orderId, totalAmount });
    } catch (err) {
      console.error("Socket Emission Error:", err);
    }

    res.status(201).json({
      success: true,
      message: 'Order created successfully',
      order
    });
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    session.endSession();
    console.error('createOrder Error:', error);
    
    // Distinguish between conflict and generic error
    if (error.message.includes('Some items became unavailable') || error.message.includes('Insufficient stock')) {
      return res.status(409).json({ success: false, message: error.message });
    }
    res.status(400).json({ success: false, message: error.message || 'Error processing order' });
  }
};

export const getUserOrders = async (req, res) => {
  try {
    const pageNum = Math.max(1, parseInt(req.query.page, 10) || 1);
    let limitNum = Math.max(1, parseInt(req.query.limit, 10) || 10);
    if (limitNum > 50) limitNum = 50; // Safety bound

    const skip = (pageNum - 1) * limitNum;

    const total = await Order.countDocuments({ user: req.user._id });
    const orders = await Order.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean();

    res.status(200).json({
      success: true,
      count: orders.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum) || 1,
      orders
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid Order ID format' });
    }

    const order = await Order.findById(id)
      .populate('user', 'name email mobile role')
      .populate('assignedAgent', 'name mobile email status');
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    // Security check: Access control
    const orderUserId = order.user?._id?.toString() || order.user?.toString();
    const isOwner = orderUserId === req.user._id.toString();
    const isAdmin = ['admin', 'SUPER_ADMIN', 'ADMIN', 'ORDER_MANAGER'].includes(req.user.role);

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Access denied: You are not authorized to view this order' });
    }

    // Fetch associated Payment details
    const payment = await Payment.findOne({ order: order._id }).lean();

    res.status(200).json({
      success: true,
      order,
      payment: payment || null
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Atomic stock restoration for cancelled orders.
 * Handles both variant items and base product items safely and idempotently.
 * Guards against double restoration and never restores delivered orders.
 */
export const restoreOrderStock = async (order, user, actorRole = 'Customer', reasonNote = '') => {
  if (!order || !order.orderItems || order.orderItems.length === 0) {
    return { success: false, message: 'No items to restore' };
  }

  // Guard: Never restore if already restored
  if (order.stockRestored) {
    return { success: false, message: 'Stock already restored' };
  }

  // Guard: Delivered orders must never restore stock
  if (order.orderStatus === 'Delivered') {
    return { success: false, message: 'Delivered orders do not restore stock' };
  }

  const restoredItems = [];

  for (const item of order.orderItems) {
    if (!item.product) continue;

    let restoredProd = null;
    let prevStock = 0;
    let newStock = 0;
    let skuSnapshot = item.sku || '';
    let nameSnapshot = item.name || '';
    let isVariantRestored = false;

    // Variant restoration: Check if order item has variant and variant exists on product
    if (item.variant) {
      const baseProd = await Product.findById(item.product);
      const variantObj = baseProd?.variants?.find(v => v._id.toString() === item.variant.toString());
      if (variantObj) {
        prevStock = variantObj.stockQuantity;
        newStock = prevStock + item.quantity;
        skuSnapshot = variantObj.sku || item.sku || baseProd.sku;
        nameSnapshot = item.name || `${baseProd.name} (${variantObj.unit})`;
        isVariantRestored = true;

        restoredProd = await Product.findOneAndUpdate(
          { _id: item.product, 'variants._id': item.variant },
          {
            $inc: {
              stockQuantity: item.quantity,
              'variants.$.stockQuantity': item.quantity
            }
          },
          { new: true }
        );
      }
    }

    // Base product / historical order restoration (when no variant or variant removed)
    if (!isVariantRestored) {
      const baseProd = await Product.findById(item.product);
      if (baseProd) {
        prevStock = baseProd.stockQuantity;
        newStock = prevStock + item.quantity;
        skuSnapshot = item.sku || baseProd.sku;
        nameSnapshot = item.name || baseProd.name;

        restoredProd = await Product.findByIdAndUpdate(
          item.product,
          { $inc: { stockQuantity: item.quantity } },
          { new: true }
        );
      }
    }

    if (restoredProd) {
      await StockMovement.create({
        product: restoredProd._id,
        variant: isVariantRestored ? item.variant : null,
        order: order._id,
        orderId: order.orderId,
        productNameSnapshot: nameSnapshot,
        skuSnapshot: skuSnapshot,
        type: 'stock_in',
        quantity: item.quantity,
        previousStock: prevStock,
        newStock: newStock,
        reason: reasonNote || `${actorRole} cancellation of Order #${order.orderId}`,
        performedBy: user?._id || order.user,
        performedByName: user?.name || actorRole,
        performedByEmail: user?.email || ''
      });

      restoredItems.push({
        product: restoredProd._id,
        variant: isVariantRestored ? item.variant : null,
        quantity: item.quantity
      });
    }
  }

  order.stockRestored = true;
  await order.save();

  return { success: true, restoredItems };
};

export const cancelOrder = async (req, res) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    if (order.orderStatus === 'Cancelled') {
      return res.status(400).json({ success: false, message: 'Order is already cancelled' });
    }

    if (!['Pending', 'Confirmed'].includes(order.orderStatus)) {
      return res.status(400).json({ success: false, message: 'Order cannot be cancelled once processing has started' });
    }

    order.orderStatus = 'Cancelled';
    order.cancelledAt = new Date();
    order.trackingHistory.push({
      status: 'Cancelled',
      note: req.body.reason || 'Order cancelled by customer.',
      timestamp: new Date()
    });
    await order.save();

    // Restore stock safely for both variants and base items
    await restoreOrderStock(
      order,
      req.user,
      'Customer',
      req.body.reason ? `Customer cancellation: ${req.body.reason}` : `Customer cancellation of Order #${order.orderId}`
    );

    res.status(200).json({ success: true, message: 'Order cancelled successfully', order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// ADMIN ORDER MANAGEMENT CONTROLLERS
// ==========================================

export const getAllOrdersAdmin = async (req, res) => {
  try {
    const {
      status,
      paymentStatus,
      search,
      sort = 'newest',
      page = 1,
      limit = 20
    } = req.query;

    const query = {};

    // Filter by Order Status
    if (status && status !== 'all' && status !== 'All') {
      query.orderStatus = String(status);
    }

    // Filter by Payment Status
    if (paymentStatus && paymentStatus !== 'all') {
      query.paymentStatus = String(paymentStatus);
    }

    // Search filter across Order ID, customer name, phone, email, product name
    if (search && typeof search === 'string' && search.trim() !== '') {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [
        { orderId: regex },
        { 'shippingAddress.fullName': regex },
        { 'shippingAddress.phone': regex },
        { 'orderItems.name': regex },
        { couponCode: regex }
      ];
    }

    // Sorting
    let sortOptions = { createdAt: -1 };
    if (sort === 'oldest') sortOptions = { createdAt: 1 };
    else if (sort === 'total_high') sortOptions = { totalAmount: -1 };
    else if (sort === 'total_low') sortOptions = { totalAmount: 1 };

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    let limitNum = Math.max(1, parseInt(limit, 10) || 20);
    if (limitNum > 100) limitNum = 100; // Safety bound
    const skip = (pageNum - 1) * limitNum;

    const total = await Order.countDocuments(query);
    const orders = await Order.find(query)
      .populate('user', 'name email mobile role')
      .populate('assignedAgent', 'name mobile email status')
      .sort(sortOptions)
      .skip(skip)
      .limit(limitNum)
      .lean();

    // Summary counts directly from MongoDB
    const totalOrdersCount = await Order.countDocuments({});
    const pendingOrdersCount = await Order.countDocuments({ orderStatus: 'Pending' });
    const confirmedOrdersCount = await Order.countDocuments({ orderStatus: 'Confirmed' });
    const processingOrdersCount = await Order.countDocuments({ orderStatus: 'Processing' });
    const outForDeliveryOrdersCount = await Order.countDocuments({ orderStatus: 'Out for Delivery' });
    const deliveredOrdersCount = await Order.countDocuments({ orderStatus: 'Delivered' });
    const cancelledOrdersCount = await Order.countDocuments({ orderStatus: 'Cancelled' });
    const paidOrdersCount = await Order.countDocuments({ paymentStatus: 'Paid' });
    const pendingPaymentCount = await Order.countDocuments({ paymentStatus: 'Pending' });

    res.status(200).json({
      success: true,
      count: orders.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum) || 1,
      orders,
      summary: {
        totalOrdersCount,
        pendingOrdersCount,
        confirmedOrdersCount,
        processingOrdersCount,
        outForDeliveryOrdersCount,
        deliveredOrdersCount,
        cancelledOrdersCount,
        paidOrdersCount,
        pendingPaymentCount
      }
    });
  } catch (error) {
    console.error('getAllOrdersAdmin Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateOrderStatusAdmin = async (req, res) => {
  try {
    const { orderStatus, paymentStatus, trackingNumber, courierName, note = '' } = req.body;
    const order = await Order.findById(req.params.id).populate('user', 'name email mobile');

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const previousOrderStatus = order.orderStatus;
    const previousPaymentStatus = order.paymentStatus;

    // Transition Protection Guards
    if (previousOrderStatus === 'Delivered' && orderStatus && orderStatus !== 'Delivered') {
      return res.status(400).json({ success: false, message: 'Delivered orders cannot be reverted to an earlier status.' });
    }

    if (previousOrderStatus === 'Cancelled' && orderStatus && orderStatus !== 'Cancelled') {
      return res.status(400).json({ success: false, message: 'Cancelled orders cannot be re-activated.' });
    }

    // Update Order Status
    if (orderStatus) {
      order.orderStatus = orderStatus;

      if (orderStatus === 'Delivered') {
        order.deliveredAt = new Date();
        order.paymentStatus = 'Paid'; // Delivered implies payment collected/verified
      } else if (orderStatus === 'Cancelled') {
        order.cancelledAt = new Date();
      }
    }

    // Update Payment Status if passed
    if (paymentStatus) {
      order.paymentStatus = paymentStatus;
    }

    if (trackingNumber) order.trackingNumber = trackingNumber.trim();
    if (courierName) order.courierName = courierName.trim();

    // Push tracking history entry
    order.trackingHistory.push({
      status: orderStatus || previousOrderStatus,
      note: note.trim() || `Status updated to ${orderStatus || previousOrderStatus} by Admin`,
      timestamp: new Date()
    });

    await order.save();

    // Trigger Notification for Order Status Change
    if (orderStatus && orderStatus !== previousOrderStatus) {
      await createNotification({
        recipient: order.user,
        recipientRole: 'USER',
        type: 'ORDER_STATUS_CHANGED',
        title: `Order #${order.orderId} ${orderStatus}`,
        message: `Your order #${order.orderId} status has been updated to ${orderStatus}.`,
        link: `/account/orders/${order._id}`,
        entityType: 'ORDER',
        entityId: order._id,
        priority: orderStatus === 'Delivered' ? 'HIGH' : 'NORMAL'
      });

      await createAdminNotification({
        recipientRole: 'ORDER_MANAGER',
        type: 'ORDER_STATUS_CHANGED',
        title: `Order #${order.orderId} Status Updated`,
        message: `Order #${order.orderId} status changed from ${previousOrderStatus} to ${orderStatus}.`,
        link: `/admin/orders/${order._id}`,
        entityType: 'ORDER',
        entityId: order._id,
        priority: 'NORMAL'
      });
    }

    // Handle Stock Restoration if Order was Cancelled AND was not already Delivered or restored
    if (orderStatus === 'Cancelled' && previousOrderStatus !== 'Cancelled' && previousOrderStatus !== 'Delivered' && !order.stockRestored) {
      await restoreOrderStock(order, req.user, 'Admin', `Admin cancellation of Order #${order.orderId}`);
    }

    // Audit Log recording
    if (req.user) {
      await AuditLog.create({
        admin: req.user._id,
        adminEmail: req.user.email,
        action: 'UPDATE_ORDER_STATUS',
        module: 'ORDER_MANAGEMENT',
        details: `Order #${order.orderId} status changed from ${previousOrderStatus} to ${order.orderStatus} (Payment: ${previousPaymentStatus} → ${order.paymentStatus})`
      });
    }

    // Socket emission for order_update
    if (order.user) {
      emitToUser(order.user._id ? order.user._id.toString() : order.user.toString(), 'order_update', {
        orderId: order.orderId,
        status: order.orderStatus
      });
    }

    res.status(200).json({ success: true, message: 'Order status updated successfully', order });
  } catch (error) {
    console.error('updateOrderStatusAdmin Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updatePaymentStatusAdmin = async (req, res) => {
  try {
    const { paymentStatus, note = '' } = req.body;
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const previousPaymentStatus = order.paymentStatus;
    order.paymentStatus = paymentStatus;

    order.trackingHistory.push({
      status: order.orderStatus,
      note: note.trim() || `Payment status changed to ${paymentStatus} by Admin`,
      timestamp: new Date()
    });

    await order.save();

    if (req.user) {
      await AuditLog.create({
        admin: req.user._id,
        adminEmail: req.user.email,
        action: 'UPDATE_PAYMENT_STATUS',
        module: 'ORDER_MANAGEMENT',
        details: `Order #${order.orderId} payment status updated from ${previousPaymentStatus} to ${paymentStatus}`
      });
    }

    res.status(200).json({ success: true, message: 'Payment status updated successfully', order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * PUT /api/orders/admin/:id/assign
 * Assign or reassign a delivery agent to an eligible order.
 * Authorized roles: SUPER_ADMIN, ADMIN, admin, ORDER_MANAGER, DELIVERY_MANAGER
 */
export const assignDeliveryAgentAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const { agentId } = req.body;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid Order ID format' });
    }

    if (!agentId || !mongoose.Types.ObjectId.isValid(agentId)) {
      return res.status(400).json({ success: false, message: 'Valid Delivery Agent ID is required' });
    }

    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    // Explicitly reject cancelled and delivered orders
    if (order.orderStatus === 'Cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Cannot assign a delivery agent to a cancelled order.'
      });
    }

    if (order.orderStatus === 'Delivered') {
      return res.status(400).json({
        success: false,
        message: 'Cannot assign a delivery agent to an order that is already delivered.'
      });
    }

    // Eligibility check: only Confirmed, Processing, or Packed according to project status rules
    const eligibleStatuses = ['Confirmed', 'Processing', 'Packed'];
    if (!eligibleStatuses.includes(order.orderStatus)) {
      return res.status(400).json({
        success: false,
        message: `Cannot assign delivery agent to order with status '${order.orderStatus}'. Only orders in [${eligibleStatuses.join(', ')}] can be assigned.`
      });
    }

    // Verify Agent exists, has role DELIVERY_AGENT, and is active
    const agent = await User.findById(agentId);
    if (!agent) {
      return res.status(404).json({ success: false, message: 'Delivery agent not found' });
    }

    if (agent.role !== 'DELIVERY_AGENT') {
      return res.status(400).json({
        success: false,
        message: `User '${agent.name}' is not a delivery agent (role: ${agent.role})`
      });
    }

    if (agent.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: `Delivery agent '${agent.name}' is currently ${agent.status}. Only active agents can be assigned.`
      });
    }

    const previousAgentId = order.assignedAgent ? order.assignedAgent.toString() : null;
    const isReassignment = previousAgentId !== null && previousAgentId !== agent._id.toString();

    // Reassignment cleanup: reset agentLastLocation so stale GPS from the old agent does not persist
    if (isReassignment) {
      order.agentLastLocation = {
        lat: null,
        lng: null,
        updatedAt: null
      };
    }

    order.assignedAgent = agent._id;
    order.agentAssignedAt = new Date();

    const note = isReassignment
      ? `Delivery agent reassigned to ${agent.name} (${agent.mobile}) by Admin`
      : `Delivery agent ${agent.name} (${agent.mobile}) assigned by Admin`;

    order.trackingHistory.push({
      status: order.orderStatus,
      note,
      timestamp: new Date()
    });

    await order.save();

    // Audit Log recording
    if (req.user) {
      await AuditLog.create({
        admin: req.user._id,
        adminEmail: req.user.email,
        action: isReassignment ? 'REASSIGN_DELIVERY_AGENT' : 'ASSIGN_DELIVERY_AGENT',
        module: 'ORDER_MANAGEMENT',
        details: `Order #${order.orderId} ${isReassignment ? 'reassigned' : 'assigned'} to agent ${agent.name} (${agent.email}) by ${req.user.email}`
      });
    }

    // Return populated safe order
    const populatedOrder = await Order.findById(order._id)
      .populate('user', 'name email mobile role')
      .populate('assignedAgent', 'name mobile email status');

    return res.status(200).json({
      success: true,
      message: isReassignment
        ? `Delivery agent successfully reassigned to ${agent.name}`
        : `Delivery agent successfully assigned to ${agent.name}`,
      order: populatedOrder
    });
  } catch (error) {
    console.error('assignDeliveryAgentAdmin Error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to assign delivery agent'
    });
  }
};
