const Order = require('../models/Order');
const OrderItem = require('../models/OrderItem');
const Product = require('../models/Product');
const User = require('../models/User');
const Review = require('../models/Review');

// Get basic dashboard counts
exports.getBasicCounts = async () => {
  const [
    totalProducts,
    totalUsers,
    totalCustomers,
    totalAdmins,
    totalOrders,
    pendingOrders,
    pendingReviews
  ] = await Promise.all([
    Product.countDocuments({ isActive: true }),
    User.countDocuments(),
    User.countDocuments({ role: 'customer' }),
    User.countDocuments({ role: 'admin' }),
    Order.countDocuments(),
    Order.countDocuments({ status: 'pending' }),
    Review.countDocuments({ isApproved: false })
  ]);

  return {
    totalProducts,
    totalUsers,
    totalCustomers,
    totalAdmins,
    totalOrders,
    pendingOrders,
    pendingReviews
  };
};

// Calculate total revenue from delivered orders
exports.calculateTotalRevenue = async () => {
  const deliveredOrders = await Order.find({
    status: { $in: ['delivered', 'shipped'] }
  });
  
  return deliveredOrders.reduce(
    (sum, order) => sum + (order.finalAmount || order.total || 0), 
    0
  );
};

// Calculate revenue for last N days
exports.calculateRevenueForDays = async (days = 30) => {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const orders = await Order.find({
    status: { $in: ['delivered', 'shipped'] },
    createdAt: { $gte: startDate }
  });

  return orders.reduce(
    (sum, order) => sum + (order.finalAmount || order.total || 0), 
    0
  );
};

// Get recent orders with items

exports.getRecentOrdersWithItems = async (limit = 5) => {
  const orders = await Order.find()
    .populate('user', 'firstName lastName email')
    .sort({ createdAt: -1 })
    .limit(limit);

  return Promise.all(
    orders.map(async (order) => {
      const orderItems = await OrderItem.find({ order: order._id })
        .populate('product', 'name images price _id');
      
      return {
        ...order.toObject(),
        orderNumber: order.orderId || order._id.toString(),
        items: orderItems.map(item => ({
          _id: item._id,
          product: item.product ? {
            _id: item.product._id,
            name: item.product.name,
            images: item.product.images || [],
            price: item.product.price
          } : null,
          productName: item.productName || item.product?.name || 'Unknown Product',
          quantity: item.quantity,
          price: item.price,
          size: item.size,
          color: item.color
        }))
      };
    })
  );
};

// Calculate top selling products
exports.calculateTopProducts = async (startDate = null, limit = 5) => {
  const dateFilter = startDate ? { createdAt: { $gte: startDate } } : {};

  const orders = await Order.find({
    ...dateFilter,
    status: { $in: ['delivered', 'shipped', 'completed'] }
  });

  const orderIds = orders.map(o => o._id);
  const orderItems = await OrderItem.find({ 
    order: { $in: orderIds } 
  }).populate('product', 'name images price _id');

  const productSalesMap = new Map();

  orderItems.forEach(item => {
    const product = item.product;
    const productId = product?._id?.toString() || item.product?.toString();
    
    if (!productId) return;

    const productName = product?.name || item.productName || 'Unknown Product';
    const productPrice = item.price || product?.price || 0;
    const productImages = product?.images || [];
    const quantity = item.quantity || 1;
    const itemTotal = quantity * productPrice;

    if (productSalesMap.has(productId)) {
      const existing = productSalesMap.get(productId);
      existing.soldCount += quantity;
      existing.revenue += itemTotal;
    } else {
      productSalesMap.set(productId, {
        _id: productId,
        name: productName,
        price: productPrice,
        images: productImages,
        soldCount: quantity,
        revenue: itemTotal
      });
    }
  });

  return Array.from(productSalesMap.values())
    .sort((a, b) => b.soldCount - a.soldCount)
    .slice(0, limit)
    .map(product => ({
      ...product,
      revenue: Math.round(product.revenue * 100) / 100
    }));
};