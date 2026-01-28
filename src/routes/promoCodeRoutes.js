const express = require('express');
const router = express.Router();
const {
  validatePromoCode,
  createPromoCode,
  getPromoCodes,
  deletePromoCode
} = require('../controllers/promoCodeController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/admin');

// User routes
router.post('/validate', protect, validatePromoCode);

// Admin routes
router.post('/', protect, authorize('admin'), createPromoCode);
router.get('/', protect, authorize('admin'), getPromoCodes);
router.delete('/:id', protect, authorize('admin'), deletePromoCode);

module.exports = router;