const express = require('express');
const router = express.Router();
const {
  getOrders,
  getOrder,
  placeOrder,
  cancelOrder,
  requestReturn
} = require('../controllers/customer/orderController'); // ✅ Updated path
const { protect } = require('../middleware/auth');

// All routes require authentication
router.use(protect);

// GET /api/orders - Get user orders
// POST /api/orders - Place new order
router.route('/')
  .get(getOrders)
  .post(placeOrder);

// GET /api/orders/:id - Get single order
router.get('/:id', getOrder);

// PUT /api/orders/:id/cancel - Cancel order
router.put('/:id/cancel', cancelOrder);

// POST /api/orders/:id/return - Request return
router.post('/:id/return', requestReturn);

module.exports = router;