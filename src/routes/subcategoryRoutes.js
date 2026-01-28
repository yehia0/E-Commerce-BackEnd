const express = require('express');
const router = express.Router();
const {
  getAllSubCategories,
  getSubCategory,
  getSubcategoryProducts,
  createSubCategory,
  updateSubCategory,
  deleteSubCategory
} = require('../controllers/subcategoryController'); // ✅ Updated path
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/admin');

// ===================================
// Public Routes
// ===================================
// GET /api/subcategories - Get all subcategories
router.get('/', getAllSubCategories);

// GET /api/subcategories/:id - Get single subcategory
router.get('/:id', getSubCategory);

// GET /api/subcategories/:id/products - Get subcategory products
router.get('/:id/products', getSubcategoryProducts);

// ===================================
// Admin Routes
// ===================================
// POST /api/subcategories - Create subcategory
router.post('/', protect, authorize('admin'), createSubCategory);

// PUT /api/subcategories/:id - Update subcategory
router.put('/:id', protect, authorize('admin'), updateSubCategory);

// DELETE /api/subcategories/:id - Delete subcategory
router.delete('/:id', protect, authorize('admin'), deleteSubCategory);

module.exports = router;