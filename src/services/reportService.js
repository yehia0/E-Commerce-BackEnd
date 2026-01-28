const Order = require('../models/Order');
const OrderItem = require('../models/OrderItem');

exports.generateSalesReportData = async (startDate, endDate) => {
  try {
    const dateFilter = {};
    
    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      
      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        throw new Error('Invalid date format. Use YYYY-MM-DD format.');
      }
      
      if (start > end) {
        throw new Error('Start date must be before end date.');
      }
      
      end.setHours(23, 59, 59, 999);
      
      dateFilter.createdAt = {
        $gte: start,
        $lte: end
      };
    }

    // Get orders with date filter
    const orders = await Order.find(dateFilter)
      .populate('user', 'firstName lastName email phone')
      .sort({ createdAt: -1 });

    // Map orders to include orderId and keep _id for internal use
    const ordersWithOrderId = orders.map(order => ({
      _id: order._id,
      orderId: order.orderId,
      user: order.user,
      status: order.status,
      totalAmount: order.totalAmount,
      shippingCost: order.shippingCost,
      discount: order.discount,
      finalAmount: order.finalAmount,
      paymentMethod: order.paymentMethod,
      shippingAddress: order.shippingAddress,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt
    }));

    // Calculate summary
    const totalRevenue = ordersWithOrderId.reduce((sum, order) => sum + order.finalAmount, 0);
    const totalOrders = ordersWithOrderId.length;
    const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

    // Get order items - IMPORTANT: Apply same date filter
    const orderIds = orders.map(o => o._id);
    
    let orderItems = [];
    if (orderIds.length > 0) {
      // Apply date filter to OrderItems too
      orderItems = await OrderItem.find({ 
        order: { $in: orderIds },
        ...(startDate && endDate ? dateFilter : {})
      })
      .populate('product', 'name')
      .lean();
    } else {
    }

    // Calculate top products
    const productSales = {};
    
    if (orderItems && orderItems.length > 0) {
      orderItems.forEach(item => {
        const productName = item.product?.name || item.productName || 'Unknown Product';
        const productId = item.product?._id?.toString() || item.productName || 'unknown';
        
        if (!productSales[productId]) {
          productSales[productId] = {
            name: productName,
            quantity: 0,
            revenue: 0
          };
        }
        
        productSales[productId].quantity += (item.quantity || 0);
        productSales[productId].revenue += ((item.price || 0) * (item.quantity || 0));
      });
    }

    const topProducts = Object.values(productSales)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10);

    // Calculate sales by date
    const salesByDate = {};
    orders.forEach(order => {
      const date = order.createdAt.toISOString().split('T')[0];
      if (!salesByDate[date]) {
        salesByDate[date] = { count: 0, total: 0 };
      }
      salesByDate[date].count++;
      salesByDate[date].total += order.finalAmount;
    });

    // Calculate orders by status
    const ordersByStatus = {};
    orders.forEach(order => {
      ordersByStatus[order.status] = (ordersByStatus[order.status] || 0) + 1;
    });

    return {
      summary: {
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        totalOrders,
        averageOrderValue: Math.round(averageOrderValue * 100) / 100,
        dateRange: {
          from: startDate || 'All time',
          to: endDate || 'Present'
        }
      },
      orders: ordersWithOrderId,
      topProducts,
      salesByDate,
      ordersByStatus
    };
  } catch (error) {
    console.error('Error in generateSalesReportData:', error);
    throw error;
  }
};