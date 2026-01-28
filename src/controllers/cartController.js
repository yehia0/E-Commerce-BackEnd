const Cart = require('../models/Cart');
const Product = require('../models/Product');

const getUserIdentifier = (req) => {
  if (req.user) {
    return { user: req.user.id };
  }
  
  if (!req.session) {
    req.session = {};
  }
  
  if (!req.session.cartId) {
    req.session.cartId = 'guest_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }
  
  return { sessionId: req.session.cartId };
};

const getFullCart = async (identifier) => {
  const cartItems = await Cart.find(identifier)
    .populate({
      path: 'product',
      select: 'name price images stock isActive',
      populate: {
        path: 'category',
        select: 'isActive'
      }
    });

  // Filter out items with inactive products or categories
  const validItems = cartItems.filter(item => 
    item.product && 
    item.product.isActive && 
    item.product.category && 
    item.product.category.isActive
  );

  let subtotal = 0;
  const items = validItems.map(item => {
    const itemTotal = item.priceChanged ? 0 : item.price * item.quantity;
    subtotal += itemTotal;
    
    return {
      _id: item._id,
      product: {
        _id: item.product._id,
        name: item.product.name,
        price: item.product.price,
        images: item.product.images,
        stock: item.product.stock,
        isActive: item.product.isActive
      },
      quantity: item.quantity,
      size: item.size || '',
      color: item.color || '',
      price: item.price,
      priceChanged: item.priceChanged,
      currentPrice: item.product?.price,
      subtotal: itemTotal
    };
  });

  const shippingCost = subtotal >= 500 ? 0 : 50;
  const total = subtotal + shippingCost;

  return {
    items,
    subtotal,
    shippingCost,
    total
  };
};

exports.getCart = async (req, res) => {
  try {
    const identifier = getUserIdentifier(req);
    const cart = await getFullCart(identifier);

    res.status(200).json({
      success: true,
      count: cart.items.length,
      data: cart
    });
  } catch (error) {
    console.error('❌ Get cart error:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving cart',
      error: error.message
    });
  }
};

exports.addToCart = async (req, res) => {
  try {
    const { productId, quantity, size, color } = req.body;

    if (!productId) {
      return res.status(400).json({
        success: false,
        message: 'Product ID is required'
      });
    }

    if (!quantity || quantity < 1) {
      return res.status(400).json({
        success: false,
        message: 'Valid quantity is required'
      });
    }

    // ✅ Populate category to check if it's active
    const product = await Product.findById(productId)
      .populate('category', 'isActive');
    
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    // ✅ Check if category is active
    if (!product.category || !product.category.isActive) {
      return res.status(400).json({
        success: false,
        message: 'This product is currently unavailable'
      });
    }

    if (!product.isActive) {
      return res.status(400).json({
        success: false,
        message: 'Product is not available'
      });
    }

    if (product.stock < quantity) {
      return res.status(400).json({
        success: false,
        message: `Only ${product.stock} items available in stock`
      });
    }

    const identifier = getUserIdentifier(req);

    let cartItem = await Cart.findOne({
      ...identifier,
      product: productId,
      size: size || { $exists: false },
      color: color || { $exists: false }
    });

    if (cartItem) {
      cartItem.quantity += quantity;
      
      if (cartItem.price !== product.price) {
        cartItem.priceChanged = true;
      }
      
      await cartItem.save();
    } else {
      cartItem = await Cart.create({
        ...identifier,
        product: productId,
        quantity,
        size: size || undefined,
        color: color || undefined,
        price: product.price
      });
    }

    const cart = await getFullCart(identifier);

    res.status(200).json({
      success: true,
      message: 'Item added to cart successfully',
      data: cart
    });
  } catch (error) {
    console.error('❌ Add to cart error:', error);
    res.status(500).json({
      success: false,
      message: 'Error adding item to cart',
      error: error.message
    });
  }
};

exports.transferGuestCart = async (req, res) => {
  try {
    const { sessionId } = req.body;
    
    if (!sessionId) {
      return res.status(400).json({
        success: false,
        message: 'Session ID is required'
      });
    }

    const guestCartItems = await Cart.find({ sessionId });

    if (guestCartItems.length === 0) {
      return res.status(200).json({
        success: true,
        message: 'No items to transfer'
      });
    }

    let transferred = 0;
    let merged = 0;

    for (const guestItem of guestCartItems) {
      const userItem = await Cart.findOne({
        user: req.user.id,
        product: guestItem.product,
        size: guestItem.size,
        color: guestItem.color
      });

      if (userItem) {
        userItem.quantity += guestItem.quantity;
        
        const product = await Product.findById(guestItem.product);
        if (product && userItem.price !== product.price) {
          userItem.priceChanged = true;
          userItem.price = product.price;
        }
        
        await userItem.save();
        merged++;
      } else {
        guestItem.user = req.user.id;
        guestItem.sessionId = undefined;
        await guestItem.save();
        transferred++;
      }
    }

    await Cart.deleteMany({ sessionId });

    res.status(200).json({
      success: true,
      message: 'Cart transferred successfully',
      data: { transferred, merged, total: transferred + merged }
    });
  } catch (error) {
    console.error('❌ Transfer cart error:', error);
    res.status(500).json({
      success: false,
      message: 'Error transferring cart',
      error: error.message
    });
  }
};

exports.updateCartItem = async (req, res) => {
  try {
    const { quantity } = req.body;
    const identifier = getUserIdentifier(req);

    const cartItem = await Cart.findOne({
      _id: req.params.id,
      ...identifier
    }).populate('product');

    if (!cartItem) {
      return res.status(404).json({
        success: false,
        message: 'Cart item not found'
      });
    }

    if (cartItem.product.stock < quantity) {
      return res.status(400).json({
        success: false,
        message: 'Insufficient stock'
      });
    }

    cartItem.quantity = quantity;
    
    if (cartItem.price !== cartItem.product.price) {
      cartItem.priceChanged = true;
    }
    
    await cartItem.save();

    const cart = await getFullCart(identifier);

    res.status(200).json({
      success: true,
      message: 'Cart item updated',
      data: cart
    });
  } catch (error) {
    console.error('❌ Update cart error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating cart item',
      error: error.message
    });
  }
};

exports.removeCartItem = async (req, res) => {
  try {
    const identifier = getUserIdentifier(req);

    const cartItem = await Cart.findOneAndDelete({
      _id: req.params.id,
      ...identifier
    });

    if (!cartItem) {
      return res.status(404).json({
        success: false,
        message: 'Cart item not found'
      });
    }

    const cart = await getFullCart(identifier);

    res.status(200).json({
      success: true,
      message: 'Item removed from cart',
      data: cart
    });
  } catch (error) {
    console.error('❌ Remove cart error:', error);
    res.status(500).json({
      success: false,
      message: 'Error removing cart item',
      error: error.message
    });
  }
};

exports.clearCart = async (req, res) => {
  try {
    const identifier = getUserIdentifier(req);
    await Cart.deleteMany(identifier);

    res.status(200).json({
      success: true,
      message: 'Cart cleared',
      data: {
        items: [],
        subtotal: 0,
        shippingCost: 0,
        total: 0
      }
    });
  } catch (error) {
    console.error('❌ Clear cart error:', error);
    res.status(500).json({
      success: false,
      message: 'Error clearing cart',
      error: error.message
    });
  }
};

exports.acceptPriceChange = async (req, res) => {
  try {
    const identifier = getUserIdentifier(req);

    const cartItem = await Cart.findOne({
      _id: req.params.id,
      ...identifier
    }).populate('product');

    if (!cartItem) {
      return res.status(404).json({
        success: false,
        message: 'Cart item not found'
      });
    }

    cartItem.price = cartItem.product.price;
    cartItem.priceChanged = false;
    await cartItem.save();

    const cart = await getFullCart(identifier);

    res.status(200).json({
      success: true,
      message: 'Price updated',
      data: cart
    });
  } catch (error) {
    console.error('❌ Accept price error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating price',
      error: error.message
    });
  }
};