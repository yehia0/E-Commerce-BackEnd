const express = require('express');
const router = express.Router();
const upload = require('../middleware/uploadImage');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/admin');

// Public controllers
const {
  getProducts,
  getProduct,
  getProductBySlug,
  getBestSellers,
  getNewArrivals,
  getRelatedProducts
} = require('../controllers/productController');

// Admin controllers
const { uploadProductImages } = require('../controllers/admin/productsController');

// ===================================
// Admin Routes (must be BEFORE /:id routes)
// ===================================

// POST /api/products/upload - Upload product images
router.post(
  '/upload',
  protect,
  authorize('admin'),
  upload.array('images', 10),
  uploadProductImages
);

// ===================================
// Public Routes
// ===================================

// GET /api/products - Get all products with filters
router.get('/', getProducts);

// GET /api/products/featured - Best Sellers / Featured
router.get('/featured', getBestSellers);

// GET /api/products/new - New Arrivals
router.get('/new', getNewArrivals);

// GET /api/products/slug/:slug - Get product by slug
router.get('/slug/:slug', getProductBySlug);

// GET /api/products/:id - Get product by ID
router.get('/:id', getProduct);

// GET /api/products/:id/related - Get related products
router.get('/:id/related', getRelatedProducts);

module.exports = router;