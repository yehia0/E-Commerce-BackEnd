const express = require('express');
const router = express.Router();
const {
  getCart,
  addToCart,
  transferGuestCart,
  updateCartItem,
  removeCartItem,
  clearCart,
  acceptPriceChange
} = require('../controllers/cartController');
const { protect } = require('../middleware/auth');

// Protected routes (require authentication)
router.get('/', protect, getCart);
router.post('/', protect, addToCart);
router.post('/add', protect, addToCart);
router.put('/:id', protect, updateCartItem);
router.delete('/:id', protect, removeCartItem);
router.put('/:id/accept-price', protect, acceptPriceChange);
router.delete('/', protect, clearCart);

// Transfer guest cart on login
router.post('/transfer', protect, transferGuestCart);

module.exports = router;