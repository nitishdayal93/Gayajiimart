import mongoose from 'mongoose';
import Order from '../models/order.model.js';
import AuditLog from '../models/auditLog.model.js';
import { emitToUser } from '../services/socket.service.js';
import { createNotification } from '../services/notification.service.js';

/**
 * GET /api/agent/orders
 * Returns orders assigned exclusively to the authenticated active delivery agent.
 */
export const getAssignedOrders = async (req, res) => {
  try {
    if (req.user.role !== 'DELIVERY_AGENT') {
      return res.status(403).json({ success: false, message: 'Access denied: Delivery Agent role required' });
    }

    if (req.user.status !== 'active') {
      return res.status(403).json({ success: false, message: 'Access denied: Account is inactive or blocked' });
    }

    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 20));
    const skip = (page - 1) * limit;
    const { status = 'all' } = req.query;

    const baseQuery = { assignedAgent: req.user._id };

    if (status === 'active') {
      baseQuery.orderStatus = { $in: ['Confirmed', 'Processing', 'Packed', 'Shipped', 'Out for Delivery'] };
    } else if (status === 'delivered') {
      baseQuery.orderStatus = 'Delivered';
    } else if (status && status !== 'all') {
      baseQuery.orderStatus = status;
    }

    const total = await Order.countDocuments(baseQuery);
    const orders = await Order.find(baseQuery)
      .select('orderId orderStatus paymentMethod paymentStatus totalAmount itemsPrice deliveryCharge shippingAddress orderItems agentAssignedAt deliveredAt createdAt updatedAt')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // Summary counts for this agent
    const activeCount = await Order.countDocuments({
      assignedAgent: req.user._id,
      orderStatus: { $in: ['Confirmed', 'Processing', 'Packed', 'Shipped', 'Out for Delivery'] }
    });
    const deliveredCount = await Order.countDocuments({
      assignedAgent: req.user._id,
      orderStatus: 'Delivered'
    });
    const totalCount = await Order.countDocuments({
      assignedAgent: req.user._id
    });

    return res.status(200).json({
      success: true,
      summary: {
        activeCount,
        deliveredCount,
        totalCount
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1
      },
      orders
    });
  } catch (error) {
    console.error('getAssignedOrders Error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to fetch assigned orders' });
  }
};

/**
 * GET /api/agent/orders/:id
 * Fetches order details only if the order is assigned to the authenticated agent.
 */
export const getAssignedOrderById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid order ID format' });
    }

    if (req.user.role !== 'DELIVERY_AGENT') {
      return res.status(403).json({ success: false, message: 'Access denied: Delivery Agent role required' });
    }

    if (req.user.status !== 'active') {
      return res.status(403).json({ success: false, message: 'Access denied: Account is inactive or blocked' });
    }

    const order = await Order.findById(id)
      .populate('user', 'name mobile')
      .select('orderId orderStatus paymentMethod paymentStatus totalAmount itemsPrice deliveryCharge discountAmount shippingAddress orderItems agentAssignedAt deliveredAt trackingHistory notes createdAt updatedAt assignedAgent')
      .lean();

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    // Security check: must be assigned to the requesting agent
    if (!order.assignedAgent || order.assignedAgent.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You are not the assigned delivery agent for this order'
      });
    }

    return res.status(200).json({
      success: true,
      order
    });
  } catch (error) {
    console.error('getAssignedOrderById Error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to fetch order details' });
  }
};

/**
 * PUT /api/agent/orders/:id/status
 * Updates delivery status of an assigned order.
 * Permitted transitions:
 *  - From Confirmed / Processing / Packed / Shipped -> Out for Delivery
 *  - From Out for Delivery -> Delivered
 */
export const updateDeliveryStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, note = '' } = req.body;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid order ID format' });
    }

    if (!status) {
      return res.status(400).json({ success: false, message: 'Target delivery status is required' });
    }

    if (req.user.role !== 'DELIVERY_AGENT') {
      return res.status(403).json({ success: false, message: 'Access denied: Delivery Agent role required' });
    }

    if (req.user.status !== 'active') {
      return res.status(403).json({ success: false, message: 'Access denied: Account is inactive or blocked' });
    }

    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    // Security check: verify assigned agent matches authenticated user
    if (!order.assignedAgent || order.assignedAgent.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You are not the assigned delivery agent for this order'
      });
    }

    const currentStatus = order.orderStatus;

    if (currentStatus === 'Delivered') {
      return res.status(400).json({
        success: false,
        message: 'Order is already delivered and cannot be modified'
      });
    }

    if (currentStatus === 'Cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Order was cancelled and cannot be updated'
      });
    }

    // Allowed target statuses an agent is permitted to set
    const allowedAgentStatuses = ['Shipped', 'Out for Delivery', 'Delivered'];
    if (!allowedAgentStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Agents are only permitted to update delivery progress (${allowedAgentStatuses.join(', ')}). Status '${status}' is not permitted.`
      });
    }

    // Transition validation
    if (status === 'Delivered') {
      // Must be Out for Delivery before marking Delivered
      if (currentStatus !== 'Out for Delivery') {
        return res.status(400).json({
          success: false,
          message: `Cannot mark order as Delivered directly from '${currentStatus}'. Order must be 'Out for Delivery' first.`
        });
      }
    } else if (status === 'Out for Delivery') {
      if (!['Confirmed', 'Processing', 'Packed', 'Shipped'].includes(currentStatus)) {
        return res.status(400).json({
          success: false,
          message: `Cannot mark order as 'Out for Delivery' from current status '${currentStatus}'.`
        });
      }
    } else if (status === 'Shipped') {
      if (!['Confirmed', 'Processing', 'Packed'].includes(currentStatus)) {
        return res.status(400).json({
          success: false,
          message: `Cannot mark order as 'Shipped' from current status '${currentStatus}'.`
        });
      }
    }

    // Perform updates
    order.orderStatus = status;

    if (status === 'Delivered') {
      order.deliveredAt = new Date();
      // If COD payment was Pending, Delivered marks payment collected
      if (order.paymentMethod === 'COD' && order.paymentStatus === 'Pending') {
        order.paymentStatus = 'Paid';
      }
    }

    const historyNote = note.trim() || `Status updated to ${status} by delivery agent ${req.user.name}`;
    order.trackingHistory.push({
      status,
      note: historyNote,
      timestamp: new Date()
    });

    await order.save();

    // Audit Logging
    await AuditLog.create({
      admin: req.user._id,
      adminEmail: req.user.email || req.user.mobile || 'delivery_agent@gayajiimart.com',
      action: 'AGENT_DELIVERY_STATUS_UPDATE',
      module: 'DELIVERY_MANAGEMENT',
      details: `Delivery agent ${req.user.name} (${req.user.mobile || req.user.email || 'N/A'}) updated Order #${order.orderId || order._id} status from ${currentStatus} to ${status}`
    });

    // Customer Notification
    if (order.user) {
      await createNotification({
        recipient: order.user,
        recipientRole: 'USER',
        type: 'ORDER_STATUS_CHANGED',
        title: `Order #${order.orderId} ${status}`,
        message: status === 'Delivered'
          ? `Your order #${order.orderId} has been successfully delivered by ${req.user.name}.`
          : `Your order #${order.orderId} is now ${status}.`,
        link: `/orders/${order._id}`,
        entityType: 'ORDER',
        entityId: order._id,
        priority: status === 'Delivered' ? 'HIGH' : 'NORMAL'
      }).catch(err => console.warn('Customer notification non-fatal error:', err.message));

      // Socket emission to user
      emitToUser(order.user.toString(), 'order_update', {
        orderId: order.orderId,
        status: order.orderStatus
      });
    }

    return res.status(200).json({
      success: true,
      message: `Order status updated to ${status} successfully`,
      order: {
        _id: order._id,
        orderId: order.orderId,
        orderStatus: order.orderStatus,
        paymentStatus: order.paymentStatus,
        deliveredAt: order.deliveredAt,
        trackingHistory: order.trackingHistory
      }
    });
  } catch (error) {
    console.error('updateDeliveryStatus Error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to update delivery status' });
  }
};

