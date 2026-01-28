const Review = require('../../models/Review');
const Product = require('../../models/Product');

/**
 * @desc    Get all reviews (approved and pending)
 * @route   GET /api/admin/reviews
 * @access  Private/Admin
 */
exports.getAllReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find()
      .populate('user', 'firstName lastName email')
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

/**
 * @desc    Get pending reviews
 * @route   GET /api/admin/reviews/pending
 * @access  Private/Admin
 */
exports.getPendingReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ isApproved: false })
      .populate('user', 'firstName lastName email')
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

/**
 * @desc    Approve review
 * @route   PUT /api/admin/reviews/:id/approve
 * @access  Private/Admin
 */
exports.approveReview = async (req, res, next) => {
  try {
    const review = await Review.findByIdAndUpdate(
      req.params.id,
      { isApproved: true },
      { new: true }
    )
      .populate('user', 'firstName lastName email')
      .populate('product', 'name images');

    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    // Update product rating
    const productId = review.product._id || review.product;
    await updateProductRating(productId);

    res.status(200).json({
      success: true,
      message: 'Review approved successfully',
      data: review
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Reject review
 * @route   PUT /api/admin/reviews/:id/reject
 * @access  Private/Admin
 */
exports.rejectReview = async (req, res, next) => {
  try {
    const review = await Review.findByIdAndUpdate(
      req.params.id,
      { isApproved: false },
      { new: true }
    )
      .populate('user', 'firstName lastName email')
      .populate('product', 'name images');

    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    // Recalculate product rating after rejecting review
    const productId = review.product._id || review.product;
    await updateProductRating(productId);

    res.status(200).json({
      success: true,
      message: 'Review rejected successfully',
      data: review
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete review (hard delete)
 * @route   DELETE /api/admin/reviews/:id
 * @access  Private/Admin
 */
exports.deleteReview = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);

    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    const productId = review.product;

    // Hard delete - remove from database
    await Review.findByIdAndDelete(req.params.id);

    // Update product rating after deletion
    await updateProductRating(productId);

    res.status(200).json({
      success: true,
      message: 'Review deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Helper function to recalculate and update product rating
 */
async function updateProductRating(productId) {
  try {
    // Get all approved reviews for this product
    const reviews = await Review.find({
      product: productId,
      isApproved: true
    });

    let averageRating = 0;
    const totalReviews = reviews.length;

    if (totalReviews > 0) {
      const totalRating = reviews.reduce((sum, review) => sum + review.rating, 0);
      averageRating = totalRating / totalReviews;
      // Round to 1 decimal place
      averageRating = Math.round(averageRating * 10) / 10;
    }

    // Update product with new rating and review count
    await Product.findByIdAndUpdate(productId, {
      rating: averageRating,
      reviewCount: totalReviews
    });
  } catch (error) {
  }
}