const express = require('express');
const router = express.Router();
const {
  getProductReviews,
  getPublicReviews,
  createReview,
  getMyReviews,
  updateReview,
  deleteReview
} = require('../controllers/customer/reviewController'); // ✅ Updated path
const { protect } = require('../middleware/auth');

// ===================================
// Public Routes
// ===================================
// GET /api/reviews - Get all approved reviews (homepage)
router.get('/', getPublicReviews);

// GET /api/reviews/product/:productId - Get product reviews
router.get('/product/:productId', getProductReviews);

// ===================================
// Protected Routes (Customer)
// ===================================
// POST /api/reviews - Create review
router.post('/', protect, createReview);

// GET /api/reviews/my-reviews - Get user's reviews
router.get('/my-reviews', protect, getMyReviews);

// PUT /api/reviews/:id - Update review
router.put('/:id', protect, updateReview);

// DELETE /api/reviews/:id - Delete review
router.delete('/:id', protect, deleteReview);

module.exports = router;