const express = require('express');
const router = express.Router();
const {
  getAllOrders,
  getOrderById,
  updateOrderStatus,
  deleteOrder,
  getReturnRequests,
  handleReturnRequest
} = require('../../controllers/admin/ordersController');

const { protect } = require('../../middleware/auth');
const { authorize } = require('../../middleware/admin');
// GET /api/admin/orders/returns
router.get('/returns', protect, authorize('admin'), getReturnRequests);
// PUT /api/admin/orders/returns/:id
router.put('/returns/:id', protect, authorize('admin'), handleReturnRequest);

// Orders CRUD routes
// GET /api/admin/orders
router.get('/', protect, authorize('admin'), getAllOrders);

// GET /api/admin/orders/:id
router.get('/:id', protect, authorize('admin'), getOrderById);

// PUT /api/admin/orders/:id/status
router.put('/:id/status', protect, authorize('admin'), updateOrderStatus);

// DELETE /api/admin/orders/:id
router.delete('/:id', protect, authorize('admin'), deleteOrder);
module.exports = router;