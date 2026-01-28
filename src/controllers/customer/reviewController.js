const Review = require('../../models/Review');
const Product = require('../../models/Product');
const OrderItem = require('../../models/OrderItem');

exports.getProductReviews = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    const reviews = await Review.find({
      product: req.params.productId,
      isApproved: true
    })
    .populate('user', 'firstName lastName')
    .sort({ createdAt: -1 })
    .limit(Number(limit))
    .skip(skip);

    const total = await Review.countDocuments({
      product: req.params.productId,
      isApproved: true
    });

    res.status(200).json({
      success: true,
      count: reviews.length,
      total,
      pages: Math.ceil(total / limit),
      currentPage: Number(page),
      data: reviews
    });
  } catch (error) {
    next(error);
  }
};

exports.getPublicReviews = async (req, res, next) => {
  try {
    const { limit = 10, page = 1 } = req.query;
    const skip = (page - 1) * limit;

    const reviews = await Review.find({
      isApproved: true
    })
    .populate('user', 'firstName lastName')
    .populate('product', 'name images')
    .sort({ createdAt: -1 })
    .limit(Number(limit))
    .skip(skip);

    const total = await Review.countDocuments({ isApproved: true });

    res.status(200).json({
      success: true,
      count: reviews.length,
      total,
      data: reviews
    });
  } catch (error) {
    next(error);
  }
};

exports.createReview = async (req, res, next) => {
  try {
    const { productId, rating, comment } = req.body;

    if (!productId || !rating || !comment) {
      return res.status(400).json({
        success: false,
        message: 'Please provide product ID, rating, and comment'
      });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be between 1 and 5'
      });
    }

    // ✅ Check if product exists and category is active
    const product = await Product.findOne({
      _id: productId,
      isActive: true
    }).populate('category', 'isActive');

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    if (!product.category || !product.category.isActive) {
      return res.status(400).json({
        success: false,
        message: 'Cannot review unavailable product'
      });
    }

    // Check if user has purchased this product
    const orderItems = await OrderItem.find({
      product: productId
    }).populate({
      path: 'order',
      match: { user: req.user.id, status: 'delivered' }
    });

    const hasPurchased = orderItems.some(item => item.order !== null);

    if (!hasPurchased) {
      return res.status(400).json({
        success: false,
        message: 'You can only review products you have purchased and received'
      });
    }

    // Check if user already reviewed this product
    const existingReview = await Review.findOne({
      user: req.user.id,
      product: productId
    });

    if (existingReview) {
      return res.status(400).json({
        success: false,
        message: 'You have already reviewed this product'
      });
    }

    const review = await Review.create({
      user: req.user.id,
      product: productId,
      rating,
      comment,
      isApproved: false
    });

    await review.populate('user', 'firstName lastName');

    res.status(201).json({
      success: true,
      message: 'Review submitted successfully. It will be published after admin approval.',
      data: review
    });
  } catch (error) {
    next(error);
  }
};

exports.getMyReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ user: req.user.id })
      .populate('product', 'name images')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: reviews.length,
      data: reviews
    });
  } catch (error) {
    next(error);
  }
};

exports.updateReview = async (req, res, next) => {
  try {
    const { rating, comment } = req.body;

    const review = await Review.findOne({
      _id: req.params.id,
      user: req.user.id
    });

    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    review.rating = rating;
    review.comment = comment;
    review.isApproved = false;
    await review.save();

    res.status(200).json({
      success: true,
      message: 'Review updated successfully. It will be reviewed by admin again.',
      data: review
    });
  } catch (error) {
    next(error);
  }
};

exports.deleteReview = async (req, res, next) => {
  try {
    const review = await Review.findOne({
      _id: req.params.id,
      user: req.user.id
    });

    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    const productId = review.product;
    await review.deleteOne();

    // Recalculate product rating
    await Review.calculateAverageRating(productId);

    res.status(200).json({
      success: true,
      message: 'Review deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};