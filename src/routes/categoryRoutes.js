const express = require('express');
const router = express.Router();
const {
  getCategories,
  getCategory,
  getCategoryProducts,
  createCategory,
  updateCategory, 
  deleteCategory
} = require('../controllers/categoryController');
const {
  getSubCategoriesByCategory,
  createSubCategoryUnderCategory
} = require('../controllers/subcategoryController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/admin');

// ===================================
// Public Routes
// ===================================
// GET /api/categories - Get all categories with subcategories
router.get('/', getCategories);

// GET /api/categories/:id - Get single category
router.get('/:id', getCategory);

// GET /api/categories/:id/subcategories - Get category subcategories
router.get('/:id/subcategories', getSubCategoriesByCategory);

// GET /api/categories/:id/products - Get category products
router.get('/:id/products', getCategoryProducts);

// ===================================
// Admin Routes
// ===================================
// POST /api/categories - Create category
router.post('/', protect, authorize('admin'), createCategory);

// POST /api/categories/:id/subcategories - Create subcategory under category
router.post('/:id/subcategories', protect, authorize('admin'), createSubCategoryUnderCategory);

// PUT /api/categories/:id - Update category
router.put('/:id', protect, authorize('admin'), updateCategory);

// DELETE /api/categories/:id - Delete category
router.delete('/:id', protect, authorize('admin'), deleteCategory);

module.exports = router;