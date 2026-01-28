const express = require('express');
const router = express.Router();
const upload = require('../../middleware/uploadImage');
const {
  uploadProductImages,
  createProduct,
  updateProduct,
  deleteProduct,
  toggleProductStatus,
  updateProductStock
} = require('../../controllers/admin/productsController');

const { protect } = require('../../middleware/auth');
const { authorize } = require('../../middleware/admin');

// POST /api/admin/products/upload - Upload product images
router.post('/upload', upload.array('images', 5), uploadProductImages);

// POST /api/admin/products - Create product
router.post('/', protect, authorize('admin'), createProduct);

// PUT /api/admin/products/:id - Update product
router.put('/:id', protect, authorize('admin'), updateProduct);
// DELETE /api/admin/products/:id - Delete product (soft delete)
router.delete('/:id', protect, authorize('admin'), deleteProduct);

// PATCH /api/admin/products/:id/toggle-status - Toggle product status
router.patch('/:id/toggle-status', protect, authorize('admin'), toggleProductStatus);

// PATCH /api/admin/products/:id/stock - Update product stock
router.patch('/:id/stock', protect, authorize('admin'), updateProductStock);

module.exports = router;