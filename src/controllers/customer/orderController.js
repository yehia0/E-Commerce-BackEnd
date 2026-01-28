const Order = require('../../models/Order');
const OrderItem = require('../../models/OrderItem');
const Cart = require('../../models/Cart');
const Product = require('../../models/Product');
const Address = require('../../models/Address');

exports.getOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .populate('user', 'firstName lastName email phone');

    // ✅ Get items for each order
    const ordersWithItems = await Promise.all(
      orders.map(async (order) => {
        const orderItems = await OrderItem.find({ order: order._id })
          .populate({
            path: 'product',
            select: 'name images price _id'
          });
        
        return {
          ...order.toObject(),
          itemsCount: orderItems.length,
          items: orderItems
        };
      })
    );

    res.status(200).json({
      success: true,
      count: ordersWithItems.length,
      data: ordersWithItems
    });
  } catch (error) {
    console.error('Get orders error:', error);
    next(error);
  }
};

exports.getOrder = async (req, res, next) => {
  try {
    const order = await Order.findOne({
      _id: req.params.id,
      user: req.user.id
    }).populate('user', 'firstName lastName email phone');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    const orderItems = await OrderItem.find({ order: order._id })
      .populate({
        path: 'product',
        select: 'name images price _id'
      });

    res.status(200).json({
      success: true,
      data: {
        order,
        items: orderItems
      }
    });
  } catch (error) {
    console.error('Get order error:', error);
    next(error);
  }
};

exports.placeOrder = async (req, res, next) => {
  try {
    const { addressId, paymentMethod, notes } = req.body;

    if (!addressId) {
      return res.status(400).json({
        success: false,
        message: 'Address is required'
      });
    }

    const cartItems = await Cart.find({ 
      user: req.user.id,
      priceChanged: false
    }).populate({
      path: 'product',
      populate: {
        path: 'category',
        select: 'isActive'
      }
    });

    if (cartItems.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Cart is empty or contains items with changed prices'
      });
    }

    for (let item of cartItems) {
      if (!item.product) {
        return res.status(400).json({
          success: false,
          message: 'One or more products no longer exist'
        });
      }

      if (!item.product.category || !item.product.category.isActive) {
        return res.status(400).json({
          success: false,
          message: `Product ${item.product.name} is no longer available`
        });
      }

      if (!item.product.isActive) {
        return res.status(400).json({
          success: false,
          message: `Product ${item.product.name} is no longer available`
        });
      }
      
      if (item.product.stock < item.quantity) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for ${item.product.name}. Available: ${item.product.stock}`
        });
      }
    }

    const address = await Address.findOne({
      _id: addressId,
      user: req.user.id
    });

    if (!address) {
      return res.status(404).json({
        success: false,
        message: 'Address not found'
      });
    }

    const totalAmount = cartItems.reduce((sum, item) => {
      return sum + (item.price * item.quantity);
    }, 0);

    const shippingCost = totalAmount >= 500 ? 0 : 50;
    const discount = 0;
    const finalAmount = totalAmount + shippingCost - discount;

    const phone = req.user.phone || address.phone || '';

    const order = await Order.create({
      user: req.user.id,
      totalAmount,
      shippingCost,
      discount,
      finalAmount,
      paymentMethod: paymentMethod || 'cash',
      shippingAddress: {
        addressLine: address.addressLine,
        city: address.city,
        state: address.state,
        type: address.type
      },
      phone,
      notes
    });

    const orderItemsData = [];
    for (let item of cartItems) {
      const orderItem = await OrderItem.create({
        order: order._id,
        product: item.product._id,
        productName: item.product.name,
        price: item.price,
        quantity: item.quantity,
        size: item.size,
        color: item.color
      });
      
      orderItemsData.push(orderItem);

      item.product.stock -= item.quantity;
      await item.product.save();
    }

    await Cart.deleteMany({ 
      user: req.user.id,
      priceChanged: false
    });

    await order.populate('user', 'firstName lastName email phone');

    res.status(201).json({
      success: true,
      message: 'Order placed successfully',
      data: {
        order,
        items: orderItemsData
      }
    });
  } catch (error) {
    console.error('Place order error:', error);
    next(error);
  }
};

exports.cancelOrder = async (req, res, next) => {
  try {
    const order = await Order.findOne({
      _id: req.params.id,
      user: req.user.id
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    if (!['pending', 'confirmed'].includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: `Order cannot be cancelled. Current status: ${order.status}`
      });
    }

    order.status = 'cancelled';
    order.cancelledAt = new Date();
    await order.save();

    const orderItems = await OrderItem.find({ order: order._id });
    for (let item of orderItems) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stock: item.quantity }
      });
    }

    res.status(200).json({
      success: true,
      message: 'Order cancelled successfully',
      data: order
    });
  } catch (error) {
    console.error('Cancel order error:', error);
    next(error);
  }
};

exports.requestReturn = async (req, res, next) => {
  try {
    const { reason } = req.body;

    const order = await Order.findOne({
      _id: req.params.id,
      user: req.user.id
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    if (order.status !== 'delivered') {
      return res.status(400).json({
        success: false,
        message: 'Only delivered orders can be returned'
      });
    }

    if (order.returnRequest.requested) {
      return res.status(400).json({
        success: false,
        message: 'Return request already submitted'
      });
    }

    if (!order.deliveredAt) {
      return res.status(400).json({
        success: false,
        message: 'Delivery date not found'
      });
    }

    const daysSinceDelivery = Math.floor(
      (Date.now() - order.deliveredAt.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (daysSinceDelivery > 14) {
      return res.status(400).json({
        success: false,
        message: 'Return period (14 days) has expired'
      });
    }

    order.returnRequest = {
      requested: true,
      requestedAt: new Date(),
      reason: reason || 'No reason provided',
      status: 'pending'
    };
    order.status = 'return-requested';
    await order.save();

    res.status(200).json({
      success: true,
      message: 'Return request submitted successfully',
      data: order
    });
  } catch (error) {
    console.error('Request return error:', error);
    next(error);
  }
};