const express = require('express');
const router = express.Router();
const {
  getAllReviews,
  getPendingReviews,
  approveReview,
  rejectReview,
  deleteReview
} = require('../../controllers/admin/reviewsController');
const { protect } = require('../../middleware/auth');
const { authorize } = require('../../middleware/admin');

// ===================================
// Admin Routes - All Protected
// ===================================

// GET /api/admin/reviews - Get all reviews
router.get('/', protect, authorize('admin'), getAllReviews);

// GET /api/admin/reviews/pending - Get pending reviews
router.get('/pending', protect, authorize('admin'), getPendingReviews);

// PUT /api/admin/reviews/:id/approve - Approve review
router.put('/:id/approve', protect, authorize('admin'), approveReview);

// PUT /api/admin/reviews/:id/reject - Reject review
router.put('/:id/reject', protect, authorize('admin'), rejectReview);

// DELETE /api/admin/reviews/:id - Delete review
router.delete('/:id', protect, authorize('admin'), deleteReview);

module.exports = router;