// Constants للتطبيق

// Pagination
const PAGINATION_DEFAULTS = {
  PAGE: 1,
  LIMIT: 12,
  MAX_LIMIT: 100
};

// Product
const PRODUCT_DEFAULTS = {
  SORT_BY: 'createdAt'
};

// Order
const ORDER_STATUS = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  PREPARING: 'preparing',
  READY: 'ready',
  SHIPPED: 'shipped',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
  REFUSED: 'refused',
  RETURN_REQUESTED: 'return-requested',
  RETURNED: 'returned'
};

// User
const USER_ROLES = {
  CUSTOMER: 'customer',
  ADMIN: 'admin'
};

const USER_STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  SUSPENDED: 'suspended'
};

// Cart
const CART_DEFAULTS = {
  PRICE_CHANGE_TOLERANCE: 0.01 // 1% tolerance
};

// File Upload
const FILE_UPLOAD = {
  MAX_SIZE: 5 * 1024 * 1024, // 5MB
  ALLOWED_TYPES: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
  UPLOAD_DIR: 'uploads/products'
};

// Rate Limiting
const RATE_LIMIT = {
  WINDOW_MS: 15 * 60 * 1000,
  API_LIMIT_DEV: 1000,
  API_LIMIT_PROD: 100,
  AUTH_LIMIT_DEV: 50,
  AUTH_LIMIT_PROD: 5
};

// Session
const SESSION_CONFIG = {
  MAX_AGE: 24 * 60 * 60 * 1000 // 24 hours
};

module.exports = {
  PAGINATION_DEFAULTS,
  PRODUCT_DEFAULTS,
  ORDER_STATUS,
  USER_ROLES,
  USER_STATUS,
  CART_DEFAULTS,
  FILE_UPLOAD,
  RATE_LIMIT,
  SESSION_CONFIG
};
