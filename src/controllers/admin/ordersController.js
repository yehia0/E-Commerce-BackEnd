const Order = require('../../models/Order');
const OrderItem = require('../../models/OrderItem');
const Product = require('../../models/Product');

/**
 * @desc    Get all orders (Admin)
 * @route   GET /api/admin/orders
 * @access  Private/Admin
 */
exports.getAllOrders = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 100 } = req.query;
    const skip = (page - 1) * limit;

    let query = {};
    if (status) query.status = status;

    const orders = await Order.find(query)
      .populate('user', 'firstName lastName email phone')
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .skip(skip);

    const ordersWithItems = await Promise.all(
      orders.map(async (order) => {
        const orderItems = await OrderItem.find({ order: order._id })
          .populate('product', 'name images price _id');
        
        const itemsFormatted = orderItems.map(item => ({
          _id: item._id,
          productId: item.product?._id || '',
          productName: item.productName || item.product?.name || 'Unknown Product',
          quantity: item.quantity,
          price: item.price,
          size: item.size,
          color: item.color,
          subtotal: item.price * item.quantity,
          product: item.product ? {
            _id: item.product._id,
            name: item.product.name,
            images: item.product.images || []
          } : null
        }));
        
        return {
          ...order.toObject(),
          itemsCount: orderItems.length,
          items: itemsFormatted
        };
      })
    );

    const total = await Order.countDocuments(query);

    res.status(200).json({
      success: true,
      count: ordersWithItems.length,
      total,
      pages: Math.ceil(total / limit),
      currentPage: Number(page),
      data: ordersWithItems
    });
  } catch (error) {
    console.error('getAllOrders Error:', error);
    next(error);
  }
};

/**
 * @desc    Get order by ID (Admin)
 * @route   GET /api/admin/orders/:id
 * @access  Private/Admin
 */
exports.getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('user', 'firstName lastName email phone');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    const orderItems = await OrderItem.find({ order: order._id })
      .populate('product', 'name images price');

    res.status(200).json({
      success: true,
      data: { order, items: orderItems }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update order status (Admin)
 * @route   PUT /api/admin/orders/:id/status
 * @access  Private/Admin
 */
exports.updateOrderStatus = async (req, res, next) => {
  try {
    const { status } = req.body;

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Restore stock if order is cancelled/refused
    if (['cancelled', 'refused'].includes(status) && 
        !['cancelled', 'refused'].includes(order.status)) {
      const orderItems = await OrderItem.find({ order: order._id });
      await Promise.all(
        orderItems.map(item => 
          Product.findByIdAndUpdate(item.product, {
            $inc: { stock: item.quantity }
          })
        )
      );
    }

    order.status = status;
    
    // Set deliveredAt timestamp when status is delivered
    if (status === 'delivered' && !order.deliveredAt) {
      order.deliveredAt = new Date();
    }
    
    await order.save();

    res.status(200).json({
      success: true,
      message: 'Order status updated successfully',
      data: order
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete order (Admin)
 * @route   DELETE /api/admin/orders/:id
 * @access  Private/Admin
 */
exports.deleteOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    await OrderItem.deleteMany({ order: order._id });
    await order.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Order deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get return requests (Admin)
 * @route   GET /api/admin/orders/returns
 * @access  Private/Admin
 */
exports.getReturnRequests = async (req, res, next) => {
  try {
    const returnRequests = await Order.find({ 
      'returnRequest.requested': true 
    })
    .sort({ 'returnRequest.requestedAt': -1 })
    .populate('user', 'firstName lastName email phone');

    res.status(200).json({
      success: true,
      count: returnRequests.length,
      data: returnRequests
    });
  } catch (error) {
    console.error('Get return requests error:', error);
    next(error);
  }
};

/**
 * @desc    Handle return request (Admin)
 * @route   PUT /api/admin/orders/returns/:id
 * @access  Private/Admin
 */
exports.handleReturnRequest = async (req, res, next) => {
  try {
    const { action, adminResponse } = req.body;

    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid action. Must be "approve" or "reject"'
      });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    if (!order.returnRequest.requested) {
      return res.status(400).json({
        success: false,
        message: 'No return request found for this order'
      });
    }

    if (action === 'approve') {
      order.returnRequest.status = 'approved';
      order.status = 'returned';
      
      // Restore stock
      const orderItems = await OrderItem.find({ order: order._id });
      for (let item of orderItems) {
        await Product.findByIdAndUpdate(item.product, {
          $inc: { stock: item.quantity }
        });
      }
    } else {
      order.returnRequest.status = 'rejected';
      order.status = 'delivered';
    }

    order.returnRequest.adminResponse = adminResponse || '';
    order.returnRequest.adminResponseAt = new Date();
    await order.save();

    res.status(200).json({
      success: true,
      message: `Return request ${action}d successfully`,
      data: order
    });
  } catch (error) {
    console.error('Handle return request error:', error);
    next(error);
  }
};