import Payment from '../models/payment.model.js';
import Order from '../models/order.model.js';
import AuditLog from '../models/auditLog.model.js';
import { createNotification, createAdminNotification } from '../services/notification.service.js';
import crypto from 'crypto';
import mongoose from 'mongoose';

/**
 * Public/Customer: Get Razorpay Payment Configuration Status
 * GET /api/payments/config
 */
export const getPaymentConfig = async (req, res) => {
  try {
    const keyId = process.env.RAZORPAY_KEY_ID || '';
    const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
    const isRazorpayEnabled = Boolean(
      keyId &&
      keySecret &&
      keyId !== 'rzp_test_placeholder_key' &&
      keySecret !== 'placeholder_secret'
    );

    return res.status(200).json({
      success: true,
      isRazorpayEnabled,
      keyId: isRazorpayEnabled ? keyId : ''
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || 'Failed to fetch payment config' });
  }
};

/**
 * Customer: Create Razorpay Order
 * POST /api/payments/razorpay/order
 */
export const createRazorpayOrder = async (req, res) => {
  try {
    const { orderId } = req.body;

    if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({ success: false, message: 'Invalid or missing Order ID' });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    // Security check: Customer can only create payment for their own order
    if (order.user.toString() !== req.user._id.toString() && !['admin', 'SUPER_ADMIN'].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Access denied: You do not own this order' });
    }

    if (order.orderStatus === 'Cancelled') {
      return res.status(400).json({ success: false, message: 'Cannot initiate payment for a cancelled order' });
    }

    if (order.paymentStatus === 'Paid') {
      return res.status(400).json({ success: false, message: 'This order is already paid' });
    }

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret || keyId === 'rzp_test_placeholder_key' || keySecret === 'placeholder_secret') {
      return res.status(400).json({
        success: false,
        message: 'Online payment via Razorpay is currently not configured on the server. Please select Cash on Delivery (COD).'
      });
    }

    // Amount strictly calculated from database order total (in paise)
    const amountInPaise = Math.round(order.totalAmount * 100);

    if (amountInPaise <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid order amount for online payment' });
    }

    // Call Razorpay API to create Razorpay Order
    const authString = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${authString}`
      },
      body: JSON.stringify({
        amount: amountInPaise,
        currency: 'INR',
        receipt: order.orderId,
        notes: {
          mongoOrderId: order._id.toString(),
          customOrderId: order.orderId
        }
      })
    });

    const rzpData = await rzpRes.json();

    if (!rzpRes.ok || !rzpData.id) {
      console.error('Razorpay API error response:', rzpData);
      return res.status(400).json({
        success: false,
        message: rzpData.error?.description || 'Failed to initialize order with Razorpay gateway'
      });
    }

    // Update payment method on order if needed
    order.paymentMethod = 'RAZORPAY';
    await order.save();

    // Link/update Payment record in DB
    let payment = await Payment.findOne({ order: order._id });
    if (payment) {
      payment.paymentMethod = 'RAZORPAY';
      payment.gatewayOrderId = rzpData.id;
      payment.amount = order.totalAmount;
      await payment.save();
    } else {
      await Payment.create({
        transactionId: `TXN-RZP-INIT-${Date.now()}`,
        order: order._id,
        user: req.user._id,
        amount: order.totalAmount,
        currency: 'INR',
        paymentMethod: 'RAZORPAY',
        paymentStatus: 'Pending',
        captured: false,
        gatewayOrderId: rzpData.id
      });
    }

    res.status(200).json({
      success: true,
      keyId,
      amount: amountInPaise,
      currency: 'INR',
      razorpayOrderId: rzpData.id,
      orderId: order._id
    });
  } catch (error) {
    console.error('createRazorpayOrder error:', error);
    res.status(500).json({ success: false, message: error.message || 'Failed to initialize Razorpay order' });
  }
};

/**
 * Customer: Verify Razorpay Payment Signature
 * POST /api/payments/razorpay/verify
 */
export const verifyRazorpayPayment = async (req, res) => {
  try {
    const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

    if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({ success: false, message: 'Invalid or missing Order ID' });
    }

    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return res.status(400).json({ success: false, message: 'Incomplete Razorpay payment response payload' });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    // Security check: Ensure order belongs to user
    if (order.user.toString() !== req.user._id.toString() && !['admin', 'SUPER_ADMIN'].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Access denied: You do not own this order' });
    }

    // Idempotency check: If order is already paid with this transaction
    let payment = await Payment.findOne({ order: order._id });
    if (order.paymentStatus === 'Paid' && payment && payment.paymentStatus === 'Success') {
      return res.status(200).json({
        success: true,
        message: 'Payment has already been verified and recorded',
        order,
        payment
      });
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret || keySecret === 'placeholder_secret') {
      return res.status(400).json({
        success: false,
        message: 'Razorpay secret key is not configured on the server. Cannot verify payment signature.'
      });
    }

    // Verify HMAC-SHA256 signature authoritatively on backend
    const body = `${razorpayOrderId}|${razorpayPaymentId}`;
    const expectedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(body)
      .digest('hex');

    const isValid = expectedSignature === razorpaySignature;

    if (!isValid) {
      // Signature verification failed - mark payment record as Failed for audit
      if (payment) {
        payment.paymentStatus = 'Failed';
        payment.failureReason = 'Razorpay signature verification failed';
        payment.gatewayOrderId = razorpayOrderId;
        payment.gatewayPaymentId = razorpayPaymentId;
        await payment.save();
      } else {
        await Payment.create({
          transactionId: razorpayPaymentId || `TXN-FAILED-${Date.now()}`,
          order: order._id,
          user: req.user._id,
          amount: order.totalAmount,
          currency: 'INR',
          paymentMethod: 'RAZORPAY',
          paymentStatus: 'Failed',
          failureReason: 'Razorpay signature verification failed',
          gatewayOrderId: razorpayOrderId,
          gatewayPaymentId: razorpayPaymentId,
          gatewaySignature: razorpaySignature
        });
      }

      order.paymentStatus = 'Failed';
      await order.save();

      return res.status(400).json({
        success: false,
        message: 'Invalid payment signature verification failed. Order will not be marked as paid.'
      });
    }

    // Valid signature: Mark Order as Paid
    order.paymentStatus = 'Paid';
    order.paymentMethod = 'RAZORPAY';
    await order.save();

    // Create or update Payment record as Success
    const txnId = razorpayPaymentId;
    if (payment) {
      payment.transactionId = txnId;
      payment.paymentMethod = 'RAZORPAY';
      payment.paymentStatus = 'Success';
      payment.captured = true;
      payment.gatewayOrderId = razorpayOrderId;
      payment.gatewayPaymentId = razorpayPaymentId;
      payment.gatewaySignature = razorpaySignature;
      payment.paidAt = new Date();
      await payment.save();
    } else {
      payment = await Payment.create({
        transactionId: txnId,
        order: order._id,
        user: req.user._id,
        amount: order.totalAmount,
        currency: 'INR',
        paymentMethod: 'RAZORPAY',
        paymentStatus: 'Success',
        captured: true,
        gatewayOrderId: razorpayOrderId,
        gatewayPaymentId: razorpayPaymentId,
        gatewaySignature: razorpaySignature,
        paidAt: new Date()
      });
    }

    await AuditLog.create({
      admin: req.user._id,
      adminEmail: req.user.email,
      action: 'PAYMENT_VERIFIED',
      module: 'PAYMENT_MANAGEMENT',
      details: `Payment of ₹${order.totalAmount} verified for Order #${order.orderId} via Razorpay (Txn: ${razorpayPaymentId})`
    });

    // Trigger PAYMENT_RECEIVED Notification
    await createAdminNotification({
      recipientRole: 'ORDER_MANAGER',
      type: 'PAYMENT_RECEIVED',
      title: 'Payment Received',
      message: `Online payment of ₹${order.totalAmount} verified for Order #${order.orderId}.`,
      link: '/admin/payments',
      entityType: 'PAYMENT',
      entityId: payment._id,
      priority: 'HIGH'
    });

    res.status(200).json({ success: true, message: 'Payment verified successfully', order, payment });
  } catch (error) {
    console.error('verifyRazorpayPayment error:', error);
    res.status(500).json({ success: false, message: error.message || 'Payment verification failed' });
  }
};

/**
 * Customer / Webhook: Handle Razorpay Webhooks (Optional backend sync)
 * POST /api/payments/razorpay/webhook
 */
export const handleRazorpayWebhook = async (req, res) => {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!webhookSecret) {
      return res.status(200).json({ success: true, message: 'Webhook secret not configured, ignored' });
    }

    const signature = req.headers['x-razorpay-signature'];
    if (!signature) {
      return res.status(400).json({ success: false, message: 'Missing x-razorpay-signature header' });
    }

    const expectedSignature = crypto
      .createHmac('sha256', webhookSecret)
      .update(JSON.stringify(req.body))
      .digest('hex');

    if (expectedSignature !== signature) {
      return res.status(400).json({ success: false, message: 'Invalid webhook signature' });
    }

    const event = req.body.event;
    const payload = req.body.payload?.payment?.entity;

    if (event === 'payment.captured' && payload) {
      const razorpayOrderId = payload.order_id;
      const razorpayPaymentId = payload.id;

      const payment = await Payment.findOne({
        $or: [{ gatewayOrderId: razorpayOrderId }, { razorpayOrderId: razorpayOrderId }]
      });

      if (payment) {
        payment.paymentStatus = 'Success';
        payment.captured = true;
        payment.gatewayPaymentId = razorpayPaymentId;
        payment.paidAt = new Date();
        await payment.save();

        const order = await Order.findById(payment.order);
        if (order && order.paymentStatus !== 'Paid') {
          order.paymentStatus = 'Paid';
          await order.save();
        }
      }
    }

    res.status(200).json({ success: true, message: 'Webhook processed successfully' });
  } catch (error) {
    console.error('handleRazorpayWebhook error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};


/**
 * Admin: Get All Payment Transactions with Search, Filtering, Sorting & Pagination
 * GET /api/admin/payments or GET /api/payments/admin/transactions
 */
export const getPaymentTransactionsAdmin = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const { search, status, method, refundStatus, sort = 'newest' } = req.query;

    const query = {};

    // Search logic across transactionId, gatewayOrderId, gatewayPaymentId, or populated Order ID / User
    if (search && search.trim() !== '') {
      const searchRegex = new RegExp(search.trim(), 'i');
      query.$or = [
        { transactionId: searchRegex },
        { gatewayOrderId: searchRegex },
        { gatewayPaymentId: searchRegex },
        { razorpayOrderId: searchRegex },
        { razorpayPaymentId: searchRegex }
      ];
    }

    // Status Filter
    if (status && status !== 'all') {
      if (status === 'Captured' || status === 'Success') {
        query.paymentStatus = { $in: ['Success', 'Captured', 'Paid'] };
      } else {
        query.paymentStatus = status;
      }
    }

    // Payment Method Filter
    if (method && method !== 'all') {
      query.paymentMethod = method.toUpperCase();
    }

    // Refund Status Filter
    if (refundStatus && refundStatus !== 'all') {
      query.refundStatus = refundStatus.toUpperCase();
    }

    // Whitelisted server-side sorting
    let sortOptions = { createdAt: -1 };
    switch (sort) {
      case 'oldest':
        sortOptions = { createdAt: 1 };
        break;
      case 'amount_high':
        sortOptions = { amount: -1 };
        break;
      case 'amount_low':
        sortOptions = { amount: 1 };
        break;
      case 'status':
        sortOptions = { paymentStatus: 1 };
        break;
      case 'newest':
      default:
        sortOptions = { createdAt: -1 };
        break;
    }

    // Compute Summary Statistics across database
    const allPayments = await Payment.find({});
    const totalPayments = allPayments.length;
    let capturedPayments = 0;
    let pendingPayments = 0;
    let failedPayments = 0;
    let totalRefundedAmount = 0;
    let partiallyRefundedCount = 0;

    allPayments.forEach((p) => {
      if (['Success', 'Captured', 'Paid'].includes(p.paymentStatus) || p.captured) {
        capturedPayments++;
      } else if (p.paymentStatus === 'Failed') {
        failedPayments++;
      } else {
        pendingPayments++;
      }

      if (p.refundedAmount > 0) {
        totalRefundedAmount += p.refundedAmount;
      }
      if (p.refundStatus === 'PARTIALLY_REFUNDED') {
        partiallyRefundedCount++;
      }
    });

    const totalFiltered = await Payment.countDocuments(query);
    const totalPages = Math.ceil(totalFiltered / limit) || 1;

    const payments = await Payment.find(query)
      .populate('user', 'name email mobile')
      .populate('order', 'orderId orderStatus paymentStatus totalAmount shippingAddress createdAt')
      .sort(sortOptions)
      .skip(skip)
      .limit(limit);

    return res.status(200).json({
      success: true,
      payments,
      summary: {
        totalPayments,
        capturedPayments,
        pendingPayments,
        failedPayments,
        totalRefundedAmount: Math.round(totalRefundedAmount * 100) / 100,
        partiallyRefundedCount
      },
      pagination: {
        page,
        limit,
        total: totalFiltered,
        totalPages
      }
    });
  } catch (error) {
    console.error('getPaymentTransactionsAdmin Error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to fetch payment transactions' });
  }
};

/**
 * Admin: Get Payment Detail by ID
 * GET /api/admin/payments/:id
 */
export const getPaymentByIdAdmin = async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id)
      .populate('user', 'name email mobile createdAt')
      .populate('order', 'orderId orderStatus paymentStatus totalAmount orderItems shippingAddress createdAt')
      .populate('refundHistory.initiatedBy', 'name email role');

    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment record not found' });
    }

    const isPaid = ['Success', 'Captured', 'Paid'].includes(payment.paymentStatus) || payment.captured;
    const refundableAmount = Math.max(0, (isPaid ? payment.amount : 0) - (payment.refundedAmount || 0));

    return res.status(200).json({
      success: true,
      payment,
      refundableAmount
    });
  } catch (error) {
    console.error('getPaymentByIdAdmin Error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Error fetching payment detail' });
  }
};

/**
 * Admin: Process Full or Partial Refund
 * POST /api/admin/payments/:id/refund or POST /api/payments/admin/:id/refund
 */
export const processRefundAdmin = async (req, res) => {
  try {
    const { amount, reason = '' } = req.body;
    const payment = await Payment.findById(req.params.id).populate('order');

    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment record not found' });
    }

    const isPaid = ['Success', 'Captured', 'Paid'].includes(payment.paymentStatus) || payment.captured;

    // Check if payment state permits refund
    if (!isPaid && payment.paymentMethod !== 'COD') {
      return res.status(400).json({
        success: false,
        message: `Refund cannot be processed for an unpaid or failed transaction (Status: ${payment.paymentStatus})`
      });
    }

    const currentRefunded = payment.refundedAmount || 0;
    const maxRefundable = Math.max(0, payment.amount - currentRefunded);

    if (maxRefundable <= 0) {
      return res.status(400).json({ success: false, message: 'This transaction has already been fully refunded' });
    }

    // Determine refund amount (if amount not specified, default to full remaining refundable amount)
    const requestedRefund = amount !== undefined && amount !== null && amount !== '' ? Number(amount) : maxRefundable;

    if (isNaN(requestedRefund) || requestedRefund <= 0) {
      return res.status(400).json({ success: false, message: 'Refund amount must be greater than zero' });
    }

    if (requestedRefund > maxRefundable) {
      return res.status(400).json({
        success: false,
        message: `Refund amount (₹${requestedRefund}) exceeds remaining refundable amount (₹${maxRefundable})`
      });
    }

    let gatewayRefundId = '';
    let gatewayNotice = '';

    // If online Razorpay payment and credentials exist, attempt real Razorpay refund
    if (payment.paymentMethod === 'RAZORPAY') {
      if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET && payment.gatewayPaymentId) {
        try {
          const authString = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64');
          const rzpRes = await fetch(`https://api.razorpay.com/v1/payments/${payment.gatewayPaymentId}/refund`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Basic ${authString}`
            },
            body: JSON.stringify({
              amount: Math.round(requestedRefund * 100),
              notes: { reason, orderId: payment.order?.orderId || '' }
            })
          });
          const rzpData = await rzpRes.json();

          if (rzpData.id) {
            gatewayRefundId = rzpData.id;
          } else {
            return res.status(400).json({
              success: false,
              message: `Razorpay refund failed: ${rzpData.error?.description || 'Gateway error'}`
            });
          }
        } catch (gatewayErr) {
          return res.status(500).json({
            success: false,
            message: `Gateway execution failed: ${gatewayErr.message}`
          });
        }
      } else {
        gatewayNotice = 'Payment gateway credentials (RAZORPAY_KEY_ID / SECRET) are not configured in environment. Manual / COD refund logged.';
      }
    }

    const newRefundedTotal = Math.round((currentRefunded + requestedRefund) * 100) / 100;
    const isFullRefund = newRefundedTotal >= payment.amount;

    const refundRecordId = `RFND-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

    payment.refundedAmount = newRefundedTotal;
    payment.refundStatus = isFullRefund ? 'REFUNDED' : 'PARTIALLY_REFUNDED';
    payment.paymentStatus = isFullRefund ? 'Refunded' : 'Partially Refunded';
    payment.refundedAt = new Date();

    payment.refundHistory.push({
      refundId: refundRecordId,
      amount: requestedRefund,
      reason: reason.trim() || (isFullRefund ? 'Full Refund' : 'Partial Refund'),
      status: isFullRefund ? 'REFUNDED' : 'PARTIALLY_REFUNDED',
      gatewayRefundId: gatewayRefundId || refundRecordId,
      initiatedBy: req.user._id,
      createdAt: new Date()
    });

    await payment.save();

    // Sync Order payment status if full refund
    if (payment.order) {
      const order = await Order.findById(payment.order._id || payment.order);
      if (order) {
        order.paymentStatus = isFullRefund ? 'Refunded' : 'Paid';
        await order.save();
      }
    }

    await AuditLog.create({
      admin: req.user._id,
      adminEmail: req.user.email,
      action: 'REFUND_CREATED',
      module: 'PAYMENT_MANAGEMENT',
      details: `Processed ${isFullRefund ? 'Full' : 'Partial'} Refund of ₹${requestedRefund} for Txn ${payment.transactionId} (${reason || 'No reason provided'})`
    });

    // Trigger REFUND_CREATED Notification
    await createAdminNotification({
      recipientRole: 'ORDER_MANAGER',
      type: 'REFUND_CREATED',
      title: `Refund Processed (₹${requestedRefund})`,
      message: `Processed ${isFullRefund ? 'full' : 'partial'} refund of ₹${requestedRefund} for Order #${payment.order?.orderId || 'N/A'}.`,
      link: '/admin/payments',
      entityType: 'PAYMENT',
      entityId: payment._id,
      priority: 'HIGH'
    });

    if (payment.user) {
      await createNotification({
        recipient: payment.user,
        recipientRole: 'USER',
        type: 'REFUND_CREATED',
        title: 'Refund Issued',
        message: `A refund of ₹${requestedRefund} has been issued for your order #${payment.order?.orderId || ''}.`,
        link: '/account/orders',
        entityType: 'PAYMENT',
        entityId: payment._id,
        priority: 'HIGH'
      });
    }

    return res.status(200).json({
      success: true,
      message: `Successfully processed ${isFullRefund ? 'full' : 'partial'} refund of ₹${requestedRefund}${gatewayNotice ? ` (${gatewayNotice})` : ''}`,
      payment,
      refundedAmount: requestedRefund,
      remainingRefundable: Math.max(0, payment.amount - newRefundedTotal)
    });
  } catch (error) {
    console.error('processRefundAdmin Error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to process refund' });
  }
};

/**
 * Admin: Update Payment Status Override (e.g. Mark COD as Captured/Paid)
 * PATCH /api/admin/payments/:id/status
 */
export const updatePaymentStatusAdmin = async (req, res) => {
  try {
    const { paymentStatus } = req.body;
    const payment = await Payment.findById(req.params.id);

    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment record not found' });
    }

    const validStatuses = ['Pending', 'Authorized', 'Captured', 'Success', 'Failed', 'Cancelled', 'Refunded', 'Partially Refunded'];
    if (!validStatuses.includes(paymentStatus)) {
      return res.status(400).json({ success: false, message: `Invalid payment status. Allowed: ${validStatuses.join(', ')}` });
    }

    const prevStatus = payment.paymentStatus;
    payment.paymentStatus = paymentStatus;

    if (['Success', 'Captured', 'Paid'].includes(paymentStatus)) {
      payment.captured = true;
      if (!payment.paidAt) payment.paidAt = new Date();
    }

    await payment.save();

    // Sync associated order
    if (payment.order) {
      const order = await Order.findById(payment.order);
      if (order) {
        if (['Success', 'Captured'].includes(paymentStatus)) {
          order.paymentStatus = 'Paid';
        } else if (paymentStatus === 'Refunded') {
          order.paymentStatus = 'Refunded';
        } else if (paymentStatus === 'Failed') {
          order.paymentStatus = 'Failed';
        }
        await order.save();
      }
    }

    await AuditLog.create({
      admin: req.user._id,
      adminEmail: req.user.email,
      action: 'PAYMENT_STATUS_CHANGED',
      module: 'PAYMENT_MANAGEMENT',
      details: `Updated Payment ${payment.transactionId} status from ${prevStatus} to ${paymentStatus}`
    });

    return res.status(200).json({
      success: true,
      message: `Payment status updated to ${paymentStatus}`,
      payment
    });
  } catch (error) {
    console.error('updatePaymentStatusAdmin Error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to update payment status' });
  }
};
