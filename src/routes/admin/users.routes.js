const express = require('express');
const router = express.Router();
const {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  updateUserStatus
} = require('../../controllers/admin/usersController');
const { protect } = require('../../middleware/auth');
const { authorize } = require('../../middleware/admin');

// GET /api/admin/users & POST /api/admin/users
router.route('/')
  .get(protect, authorize('admin'), getAllUsers)      // Get all users
  .post(protect, authorize('admin'), createUser);     // Create new user

// GET /api/admin/users/:id & PUT /api/admin/users/:id & DELETE /api/admin/users/:id
router.route('/:id')
  .get(getUserById)      // Get single user
  .put(protect, authorize('admin'), updateUser)       // Update user
  .delete(protect, authorize('admin'), deleteUser);   // Delete user

// PATCH /api/admin/users/:id/status
router.patch('/:id/status', updateUserStatus);  // Update user status

module.exports = router;