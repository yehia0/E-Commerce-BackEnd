const express = require('express');
const router = express.Router();
const { protect } = require('../../middleware/auth');
const { authorize } = require('../../middleware/admin');

// Import route modules
const dashboardRoutes = require('./dashboard.routes');
const ordersRoutes = require('./orders.routes');
const usersRoutes = require('./users.routes');
const reportsRoutes = require('./reports.routes');
const reviewsRoutes = require('./reviews.routes');
const productsRoutes = require('./products.routes');

// MIDDLEWARE - All admin routes are protected
router.use(protect);              // Require authentication
router.use(authorize('admin'));   // Require admin role

// Mount routes
router.use('/dashboard', dashboardRoutes);    // /api/admin/dashboard
router.use('/orders', ordersRoutes);          // /api/admin/orders
router.use('/users', usersRoutes);            // /api/admin/users
router.use('/reports', reportsRoutes);        // /api/admin/reports
router.use('/reviews', reviewsRoutes);        // /api/admin/reviews
router.use('/products', productsRoutes);      // /api/admin/products

module.exports = router;