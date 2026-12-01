import Order from '../models/order.model.js';
import Product from '../models/product.model.js';
import User from '../models/user.model.js';
import Payment from '../models/payment.model.js';

/**
 * Helper to calculate date range boundary objects based on period query param
 */
const parseDateRange = (period = '30days', startDateParam, endDateParam) => {
  const now = new Date();
  let start = new Date();
  let end = new Date();

  switch (period) {
    case 'today':
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      break;

    case '7days':
      start.setDate(now.getDate() - 7);
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      break;

    case '30days':
      start.setDate(now.getDate() - 30);
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      break;

    case 'month':
      start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
      break;

    case 'custom':
      if (startDateParam) {
        start = new Date(startDateParam);
        start.setHours(0, 0, 0, 0);
      } else {
        start.setDate(now.getDate() - 30);
        start.setHours(0, 0, 0, 0);
      }
      if (endDateParam) {
        end = new Date(endDateParam);
        end.setHours(23, 59, 59, 999);
      } else {
        end.setHours(23, 59, 59, 999);
      }
      break;

    default:
      start.setDate(now.getDate() - 30);
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      break;
  }

  return { start, end };
};

/**
 * Helper to generate an array of formatted date strings YYYY-MM-DD between two dates
 */
const getDatesInRange = (startDate, endDate) => {
  const dates = [];
  const curr = new Date(startDate);
  const end = new Date(endDate);

  while (curr <= end) {
    const yyyy = curr.getFullYear();
    const mm = String(curr.getMonth() + 1).padStart(2, '0');
    const dd = String(curr.getDate()).padStart(2, '0');
    dates.push(`${yyyy}-${mm}-${dd}`);
    curr.setDate(curr.getDate() + 1);
  }
  return dates;
};

/**
 * @desc    Get Admin Overview Reports & Analytics
 * @route   GET /api/admin/reports/overview
 * @access  Private/Admin
 */
export const getReportsOverview = async (req, res) => {
  try {
    const { period = '30days', startDate, endDate } = req.query;
    const { start, end } = parseDateRange(period, startDate, endDate);

    const matchDateRange = { createdAt: { $gte: start, $lte: end } };

    // 1. Sales & Orders Aggregation
    const orderMetricsPromise = Order.aggregate([
      { $match: matchDateRange },
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          deliveredOrders: {
            $sum: { $cond: [{ $eq: ['$orderStatus', 'Delivered'] }, 1, 0] }
          },
          processingOrders: {
            $sum: {
              $cond: [
                {
                  $in: [
                    '$orderStatus',
                    ['Pending', 'Confirmed', 'Processing', 'Packed', 'Shipped', 'Out for Delivery']
                  ]
                },
                1,
                0
              ]
            }
          },
          cancelledOrders: {
            $sum: { $cond: [{ $eq: ['$orderStatus', 'Cancelled'] }, 1, 0] }
          },
          grossRevenue: {
            $sum: {
              $cond: [{ $ne: ['$orderStatus', 'Cancelled'] }, '$totalAmount', 0]
            }
          },
          validOrdersCount: {
            $sum: {
              $cond: [{ $ne: ['$orderStatus', 'Cancelled'] }, 1, 0]
            }
          },
          codOrders: {
            $sum: { $cond: [{ $eq: ['$paymentMethod', 'COD'] }, 1, 0] }
          }
        }
      }
    ]);

    // 2. Payments & Refunds Aggregation
    const paymentMetricsPromise = Payment.aggregate([
      { $match: matchDateRange },
      {
        $group: {
          _id: null,
          totalPayments: { $sum: 1 },
          successfulPayments: {
            $sum: {
              $cond: [
                { $in: ['$paymentStatus', ['Captured', 'Success', 'Paid']] },
                1,
                0
              ]
            }
          },
          failedPayments: {
            $sum: { $cond: [{ $eq: ['$paymentStatus', 'Failed'] }, 1, 0] }
          },
          totalRefunded: { $sum: '$refundedAmount' }
        }
      }
    ]);

    // 3. Top Selling Products
    const topProductsPromise = Order.aggregate([
      { $match: { ...matchDateRange, orderStatus: { $ne: 'Cancelled' } } },
      { $unwind: '$orderItems' },
      {
        $group: {
          _id: '$orderItems.product',
          name: { $first: '$orderItems.name' },
          image: { $first: '$orderItems.image' },
          price: { $first: '$orderItems.price' },
          totalSold: { $sum: '$orderItems.quantity' },
          totalRevenue: {
            $sum: { $multiply: ['$orderItems.price', '$orderItems.quantity'] }
          }
        }
      },
      { $sort: { totalSold: -1 } },
      { $limit: 5 }
    ]);

    // 4. Product Stock Status
    const lowStockPromise = Product.countDocuments({
      countInStock: { $lte: 10, $gt: 0 }
    });
    const outOfStockPromise = Product.countDocuments({ countInStock: 0 });

    // 5. Customers Metrics
    const totalCustomersPromise = User.countDocuments({ role: 'customer' });
    const newCustomersPromise = User.countDocuments({
      role: 'customer',
      createdAt: { $gte: start, $lte: end }
    });

    // 6. Daily Sales & Orders Trend Series
    const dailyTrendRawPromise = Order.aggregate([
      { $match: matchDateRange },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
          },
          revenue: {
            $sum: {
              $cond: [{ $ne: ['$orderStatus', 'Cancelled'] }, '$totalAmount', 0]
            }
          },
          orders: { $sum: 1 },
          delivered: {
            $sum: { $cond: [{ $eq: ['$orderStatus', 'Delivered'] }, 1, 0] }
          }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Resolve all promises in parallel
    const [
      orderMetrics,
      paymentMetrics,
      topProducts,
      lowStockCount,
      outOfStockCount,
      totalCustomers,
      newCustomers,
      dailyTrendRaw
    ] = await Promise.all([
      orderMetricsPromise,
      paymentMetricsPromise,
      topProductsPromise,
      lowStockPromise,
      outOfStockPromise,
      totalCustomersPromise,
      newCustomersPromise,
      dailyTrendRawPromise
    ]);

    const orderData = orderMetrics[0] || {
      totalOrders: 0,
      deliveredOrders: 0,
      processingOrders: 0,
      cancelledOrders: 0,
      grossRevenue: 0,
      validOrdersCount: 0,
      codOrders: 0
    };

    const paymentData = paymentMetrics[0] || {
      totalPayments: 0,
      successfulPayments: 0,
      failedPayments: 0,
      totalRefunded: 0
    };

    const grossRevenue = orderData.grossRevenue || 0;
    const totalRefunded = paymentData.totalRefunded || 0;
    const netRevenue = Math.max(0, grossRevenue - totalRefunded);
    const validOrdersCount = orderData.validOrdersCount || 0;
    const averageOrderValue = validOrdersCount > 0 ? Math.round(netRevenue / validOrdersCount) : 0;

    // Fill gap dates for daily trend
    const dateList = getDatesInRange(start, end);
    const dailyMap = new Map();
    dailyTrendRaw.forEach((item) => {
      dailyMap.set(item._id, {
        revenue: item.revenue || 0,
        orders: item.orders || 0,
        delivered: item.delivered || 0
      });
    });

    const dailyTrend = dateList.map((dateStr) => {
      const match = dailyMap.get(dateStr) || { revenue: 0, orders: 0, delivered: 0 };
      // Format display date like "16 Sep"
      const dateObj = new Date(dateStr + 'T00:00:00');
      const label = dateObj.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
      return {
        date: dateStr,
        label,
        revenue: match.revenue,
        orders: match.orders,
        delivered: match.delivered
      };
    });

    res.json({
      success: true,
      data: {
        period,
        startDate: start.toISOString(),
        endDate: end.toISOString(),
        sales: {
          grossRevenue,
          netRevenue,
          totalOrders: orderData.totalOrders,
          averageOrderValue
        },
        orders: {
          totalOrders: orderData.totalOrders,
          delivered: orderData.deliveredOrders,
          processing: orderData.processingOrders,
          cancelled: orderData.cancelledOrders
        },
        products: {
          topSelling: topProducts || [],
          lowStockCount,
          outOfStockCount
        },
        customers: {
          totalCustomers,
          newCustomers
        },
        payments: {
          successfulPayments: paymentData.successfulPayments,
          failedPayments: paymentData.failedPayments,
          codOrders: orderData.codOrders,
          totalRefunded
        },
        dailyTrend
      }
    });
  } catch (error) {
    console.error('Error in getReportsOverview:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate reports overview analytics',
      error: error.message
    });
  }
};

/**
 * @desc    Export Sales & Orders CSV Report
 * @route   GET /api/admin/reports/export
 * @access  Private/Admin
 */
export const exportSalesReportCSV = async (req, res) => {
  try {
    const { period = '30days', startDate, endDate } = req.query;
    const { start, end } = parseDateRange(period, startDate, endDate);

    const orders = await Order.find({
      createdAt: { $gte: start, $lte: end }
    })
      .populate('user', 'name email phone')
      .sort({ createdAt: -1 })
      .lean();

    // Build CSV Content
    let csv = 'Order ID,Date,Customer Name,Customer Email,Customer Phone,Items Count,Total Amount (INR),Payment Method,Payment Status,Order Status\n';

    orders.forEach((order) => {
      const orderId = `"${order.orderId || order._id}"`;
      const date = `"${new Date(order.createdAt).toLocaleString('en-IN')}"`;
      const customerName = `"${order.user?.name || order.shippingAddress?.fullName || 'Guest'}"`;
      const customerEmail = `"${order.user?.email || 'N/A'}"`;
      const customerPhone = `"${order.user?.phone || order.shippingAddress?.phone || 'N/A'}"`;
      const itemsCount = order.orderItems?.length || 0;
      const totalAmount = order.totalAmount || 0;
      const paymentMethod = `"${order.paymentMethod || 'COD'}"`;
      const paymentStatus = `"${order.paymentStatus || 'Pending'}"`;
      const orderStatus = `"${order.orderStatus || 'Pending'}"`;

      csv += `${orderId},${date},${customerName},${customerEmail},${customerPhone},${itemsCount},${totalAmount},${paymentMethod},${paymentStatus},${orderStatus}\n`;
    });

    const filename = `GayaJiiMart_Sales_Report_${period}_${new Date().toISOString().split('T')[0]}.csv`;

    res.header('Content-Type', 'text/csv');
    res.header('Content-Disposition', `attachment; filename="${filename}"`);
    return res.status(200).send(csv);
  } catch (error) {
    console.error('Error exporting sales report CSV:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to export sales report CSV',
      error: error.message
    });
  }
};
