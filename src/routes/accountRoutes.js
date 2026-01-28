const express = require('express');
const router = express.Router();
const {
  getProfile,
  updateProfile,
  changePassword,
  getAddresses,
  addAddress,
  updateAddress,
  deleteAddress,
  getWishlist,
  addToWishlist,
  removeFromWishlist
} = require('../controllers/accountController');
const { protect } = require('../middleware/auth');

router.use(protect); // All account routes are protected

// Profile routes
router.get('/profile', getProfile);
router.put('/profile', updateProfile);
router.put('/password', changePassword);

// Address routes
router.route('/addresses')
  .get(getAddresses)
  .post(addAddress);

router.route('/addresses/:id')
  .put(updateAddress)
  .delete(deleteAddress);

// Wishlist routes
router.route('/wishlist')
  .get(getWishlist)
  .post(addToWishlist);

router.delete('/wishlist/:id', removeFromWishlist);

module.exports = router;