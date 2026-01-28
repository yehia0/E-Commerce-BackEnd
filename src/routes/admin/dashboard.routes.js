const express = require('express');
const router = express.Router();
const {
  getDashboardStats,
  getTopSellingProducts
} = require('../../controllers/admin/dashboardController');
const { protect } = require('../../middleware/auth');
const { authorize } = require('../../middleware/admin');

// GET /api/admin/dashboard
router.get('/', protect, authorize('admin'), getDashboardStats);

// GET /api/admin/dashboard/top-products
router.get('/top-products', protect, authorize('admin'), getTopSellingProducts);

module.exports = router;