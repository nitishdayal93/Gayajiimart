import Order from '../models/order.model.js';
import Product from '../models/product.model.js';
import User from '../models/user.model.js';
import AuditLog from '../models/auditLog.model.js';
import Address from '../models/address.model.js';
import { disconnectUserSockets } from '../services/socket.service.js';

export const getDashboardStats = async (req, res) => {
  try {
    const { range = '30days' } = req.query;

    // Date calculations
    const now = new Date();
    let startDate = new Date();

    if (range === 'today') {
      startDate.setHours(0, 0, 0, 0);
    } else if (range === '7days') {
      startDate.setDate(now.getDate() - 7);
    } else if (range === 'thisMonth') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    } else {
      // 30 days default
      startDate.setDate(now.getDate() - 30);
    }

    // Orders status Breakdown
    const pendingOrdersCount = await Order.countDocuments({ orderStatus: 'Pending' });
    const processingOrdersCount = await Order.countDocuments({ orderStatus: 'Processing' });
    const outForDeliveryOrdersCount = await Order.countDocuments({ orderStatus: 'Out for Delivery' });
    const totalOrdersCount = await Order.countDocuments({});

    // Customer & Product Metrics
    const totalCustomers = await User.countDocuments({ role: { $in: ['user', 'CUSTOMER'] } });
    const totalProducts = await Product.countDocuments({ status: 'active' });

    // Revenue calculation (excluding Cancelled & Failed orders)
    const validOrdersQuery = { orderStatus: { $ne: 'Cancelled' } };
    
    // Range-based Orders & Revenue
    const rangeAgg = await Order.aggregate([
      { $match: { ...validOrdersQuery, createdAt: { $gte: startDate } } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } }
    ]);
    const rangeRevenue = rangeAgg[0]?.total || 0;

    // Today's Orders & Revenue
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayAgg = await Order.aggregate([
      { $match: { ...validOrdersQuery, createdAt: { $gte: todayStart } } },
      { $group: { _id: null, total: { $sum: '$totalAmount' }, count: { $sum: 1 } } }
    ]);
    const todayRevenue = todayAgg[0]?.total || 0;
    const todayOrdersCount = todayAgg[0]?.count || 0;

    // Total All-Time Valid Revenue
    const allValidAgg = await Order.aggregate([
      { $match: validOrdersQuery },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } }
    ]);
    const totalRevenue = allValidAgg[0]?.total || 0;

    // Low stock items list & count
    const lowStockProducts = await Product.find({ stockQuantity: { $lte: 5 } })
      .populate('category', 'name')
      .select('name sku stockQuantity unit price discountPrice status category')
      .limit(6)
      .lean();
    const lowStockCount = await Product.countDocuments({ stockQuantity: { $lte: 5 } });

    // Recent orders
    const recentOrders = await Order.find({})
      .populate('user', 'name email mobile')
      .sort({ createdAt: -1 })
      .limit(6)
      .lean();

    // Recent customers
    const recentCustomers = await User.find({ role: { $in: ['user', 'CUSTOMER'] } })
      .select('-password')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

    res.status(200).json({
      success: true,
      stats: {
        totalRevenue,
        todayRevenue,
        todayOrdersCount,
        rangeRevenue,
        totalOrdersCount,
        pendingOrdersCount,
        processingOrdersCount,
        outForDeliveryOrdersCount,
        totalCustomers,
        totalProducts,
        lowStockCount
      },
      recentOrders,
      lowStockProducts,
      recentCustomers
    });
  } catch (error) {
    console.error('getDashboardStats Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getInventoryStats = async (req, res) => {
  try {
    const products = await Product.find({})
      .populate('category', 'name')
      .select('name sku price stockQuantity status category isGayaSpecial')
      .sort({ stockQuantity: 1 });

    res.status(200).json({ success: true, count: products.length, products });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateStockQuantity = async (req, res) => {
  try {
    const { stockQuantity, variantId } = req.body;
    const product = await Product.findById(req.params.productId);
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

    if (variantId && product.variants && product.variants.length > 0) {
      const variant = product.variants.id(variantId);
      if (variant) {
        variant.stockQuantity = Math.max(0, Number(stockQuantity) || 0);
        product.stockQuantity = product.variants.reduce((sum, v) => sum + (Number(v.stockQuantity) || 0), 0);
      }
    } else {
      product.stockQuantity = Math.max(0, Number(stockQuantity) || 0);
    }
    await product.save();
    res.status(200).json({ success: true, message: 'Stock updated', product });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getCustomersAdmin = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const { search, status, dateRange, sort = 'newest' } = req.query;

    const query = { role: { $in: ['user', 'CUSTOMER'] } };

    if (status && status !== 'all') {
      query.status = status;
    }

    if (search && search.trim() !== '') {
      const searchRegex = new RegExp(search.trim(), 'i');
      query.$or = [
        { name: searchRegex },
        { email: searchRegex },
        { mobile: searchRegex }
      ];
    }

    if (dateRange && dateRange !== 'all') {
      const now = new Date();
      let startDate = new Date();
      if (dateRange === 'today') {
        startDate.setHours(0, 0, 0, 0);
      } else if (dateRange === '7days') {
        startDate.setDate(now.getDate() - 7);
      } else if (dateRange === '30days') {
        startDate.setDate(now.getDate() - 30);
      }
      query.createdAt = { $gte: startDate };
    }

    // Determine sort field for DB query if possible
    let dbSort = { createdAt: -1 };
    if (sort === 'oldest') dbSort = { createdAt: 1 };
    else if (sort === 'name_asc') dbSort = { name: 1 };
    else if (sort === 'name_desc') dbSort = { name: -1 };

    // Get overall summary metrics
    const totalCustomers = await User.countDocuments({ role: { $in: ['user', 'CUSTOMER'] } });
    const activeCustomers = await User.countDocuments({ role: { $in: ['user', 'CUSTOMER'] }, status: 'active' });
    const blockedCustomers = await User.countDocuments({ role: { $in: ['user', 'CUSTOMER'] }, status: 'blocked' });
    
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const newCustomers30Days = await User.countDocuments({
      role: { $in: ['user', 'CUSTOMER'] },
      createdAt: { $gte: thirtyDaysAgo }
    });

    // Compute bulk order stats for all matching users via Aggregation
    const orderStats = await Order.aggregate([
      { $match: { orderStatus: { $ne: 'Cancelled' } } },
      {
        $group: {
          _id: '$user',
          orderCount: { $sum: 1 },
          totalSpent: { $sum: '$totalAmount' }
        }
      }
    ]);

    const statsMap = {};
    orderStats.forEach((stat) => {
      if (stat._id) {
        statsMap[stat._id.toString()] = {
          orderCount: stat.orderCount,
          totalSpent: stat.totalSpent
        };
      }
    });

    let rawCustomers = await User.find(query)
      .select('-password -resetPasswordToken -resetPasswordExpires')
      .sort(dbSort)
      .lean();

    // Map stats to customer objects
    let customerList = rawCustomers.map((cust) => {
      const stats = statsMap[cust._id.toString()] || { orderCount: 0, totalSpent: 0 };
      return {
        ...cust,
        orderCount: stats.orderCount,
        totalSpent: stats.totalSpent
      };
    });

    // If sorting by orderCount or totalSpent, do in-memory sort
    if (sort === 'highest_spent') {
      customerList.sort((a, b) => b.totalSpent - a.totalSpent);
    } else if (sort === 'lowest_spent') {
      customerList.sort((a, b) => a.totalSpent - b.totalSpent);
    } else if (sort === 'most_orders') {
      customerList.sort((a, b) => b.orderCount - a.orderCount);
    } else if (sort === 'least_orders') {
      customerList.sort((a, b) => a.orderCount - b.orderCount);
    }

    const total = customerList.length;
    const paginatedCustomers = customerList.slice(skip, skip + limit);

    res.status(200).json({
      success: true,
      summary: {
        totalCustomers,
        activeCustomers,
        blockedCustomers,
        newCustomers30Days
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1
      },
      customers: paginatedCustomers
    });
  } catch (error) {
    console.error('getCustomersAdmin Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getCustomerDetailAdmin = async (req, res) => {
  try {
    const { userId } = req.params;
    const user = await User.findOne({ _id: userId, role: { $in: ['user', 'CUSTOMER'] } })
      .select('-password -resetPasswordToken -resetPasswordExpires')
      .lean();

    if (!user) {
      return res.status(404).json({ success: false, message: 'Customer not found' });
    }

    // Get saved addresses
    const addresses = await Address.find({ user: userId }).lean();

    // Order metrics
    const totalOrders = await Order.countDocuments({ user: userId });
    const deliveredOrders = await Order.countDocuments({ user: userId, orderStatus: 'Delivered' });
    const cancelledOrders = await Order.countDocuments({ user: userId, orderStatus: 'Cancelled' });
    const pendingOrders = await Order.countDocuments({
      user: userId,
      orderStatus: { $in: ['Pending', 'Processing', 'Out for Delivery'] }
    });

    const validOrders = await Order.find({ user: userId, orderStatus: { $ne: 'Cancelled' } });
    const totalSpent = validOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);

    // Recent orders
    const recentOrders = await Order.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(10)
      .select('orderId createdAt items totalAmount paymentStatus orderStatus paymentMethod')
      .lean();

    const formattedOrders = recentOrders.map(o => ({
      ...o,
      itemsCount: Array.isArray(o.items) ? o.items.length : 0
    }));

    res.status(200).json({
      success: true,
      customer: user,
      addresses,
      orderSummary: {
        totalOrders,
        deliveredOrders,
        cancelledOrders,
        pendingOrders,
        totalSpent
      },
      recentOrders: formattedOrders
    });
  } catch (error) {
    console.error('getCustomerDetailAdmin Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const toggleCustomerStatusAdmin = async (req, res) => {
  try {
    const { userId } = req.params;
    const { status, reason } = req.body || {};

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    const adminRoles = ['admin', 'SUPER_ADMIN', 'ADMIN', 'PRODUCT_MANAGER', 'ORDER_MANAGER', 'DELIVERY_MANAGER'];
    if (adminRoles.includes(user.role)) {
      return res.status(403).json({ success: false, message: 'Cannot modify account status of administrative accounts.' });
    }

    const previousStatus = user.status || 'active';
    const newStatus = status ? status : (previousStatus === 'active' ? 'blocked' : 'active');

    user.status = newStatus;
    await user.save();

    if (newStatus === 'blocked') {
      await disconnectUserSockets(user._id);
    }

    const action = newStatus === 'blocked' ? 'CUSTOMER_BLOCKED' : 'CUSTOMER_UNBLOCKED';
    await AuditLog.create({
      admin: req.user._id,
      adminEmail: req.user.email,
      action,
      module: 'CUSTOMER_MANAGEMENT',
      details: `Customer ${user.email} (${user.name}) status changed from ${previousStatus} to ${newStatus}.${reason ? ` Reason: ${reason}` : ''}`
    });

    const updatedUser = user.toObject();
    delete updatedUser.password;
    delete updatedUser.resetPasswordToken;
    delete updatedUser.resetPasswordExpires;

    res.status(200).json({
      success: true,
      message: `Customer status updated to ${newStatus}`,
      user: updatedUser
    });
  } catch (error) {
    console.error('toggleCustomerStatusAdmin Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getReportsCSV = async (req, res) => {
  try {
    const orders = await Order.find({}).populate('user', 'name email').sort({ createdAt: -1 });
    let csv = 'Order ID,Customer Name,Date,Payment Method,Payment Status,Order Status,Total Amount (INR)\n';

    orders.forEach(o => {
      const dateStr = new Date(o.createdAt).toISOString().split('T')[0];
      const custName = o.shippingAddress?.fullName || o.user?.name || 'Guest';
      csv += `"${o.orderId}","${custName}","${dateStr}","${o.paymentMethod}","${o.paymentStatus}","${o.orderStatus}",${o.totalAmount}\n`;
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=gaya_jii_mart_sales_report.csv');
    res.status(200).send(csv);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
