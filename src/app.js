const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const session = require('express-session');
const path = require('path');

// Import Routes
const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const subcategoryRoutes = require('./routes/subcategoryRoutes');
const cartRoutes = require('./routes/cartRoutes');
const orderRoutes = require('./routes/orderRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const accountRoutes = require('./routes/accountRoutes');
const adminRoutes = require('./routes/admin');
const promoCodeRoutes = require('./routes/promoCodeRoutes');

// Import Error Handler
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Security Middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  contentSecurityPolicy: false
}));

// CORS Configuration
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:4200',
  credentials: true
}));

// Session Middleware (for guest cart)
app.use(session({
  secret: process.env.SESSION_SECRET || 'your-session-secret-key',
  resave: false,
  saveUninitialized: true,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Body Parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rate Limiting - Development vs Production
const isProduction = process.env.NODE_ENV === 'production';

// General API rate limiter
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: isProduction ? 100 : 1000,
  message: 'Too many requests from this IP, please try again later.',
  skip: (req) => {
    if (!isProduction && req.path.includes('/admin')) {
      return true;
    }
    return false;
  }
});

// Strict rate limiter for auth routes (prevent brute force)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: isProduction ? 5 : 50,
  message: 'Too many login attempts, please try again later.'
});

// Apply rate limiters
app.use('/api', apiLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

// Static Files - Serve uploads directory
const uploadsPath = path.join(__dirname, '../uploads');
app.use('/uploads', express.static(uploadsPath));

// Health Check Route
app.get('/health', (req, res) => {
  res.status(200).json({ 
    success: true, 
    message: 'Server is running!',
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString(),
    uploadsPath: uploadsPath,
    rateLimitInfo: {
      generalApiLimit: isProduction ? 100 : 1000,
      authLimit: isProduction ? 5 : 50,
      window: '15 minutes'
    },
    architecture: {
      structure: 'Modular Controllers & Routes',
      controllers: {
        customer: ['orders', 'reviews'],
        admin: ['dashboard', 'orders', 'users', 'products', 'reviews', 'reports'],
        public: ['products', 'categories', 'subcategories', 'cart', 'account']
      },
      routes: {
        public: [
          '/api/auth',
          '/api/products',
          '/api/categories', 
          '/api/subcategories',
          '/api/cart',
          '/api/reviews'
        ],
        authenticated: [
          '/api/orders',
          '/api/account'
        ],
        admin: [
          '/api/admin/dashboard',
          '/api/admin/orders',
          '/api/admin/users',
          '/api/admin/products',
          '/api/admin/reviews',
          '/api/admin/reports'
        ]
      }
    }
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/subcategories', subcategoryRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/account', accountRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/promo-codes', promoCodeRoutes);

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
    availableRoutes: {
      public: {
        auth: '/api/auth',
        products: '/api/products',
        categories: '/api/categories',
        subcategories: '/api/subcategories',
        reviews: '/api/reviews'
      },
      authenticated: {
        cart: '/api/cart',
        orders: '/api/orders',
        account: '/api/account'
      },
      admin: {
        dashboard: '/api/admin/dashboard',
        orders: '/api/admin/orders',
        users: '/api/admin/users',
        products: '/api/admin/products',
        reviews: '/api/admin/reviews',
        reports: '/api/admin/reports'
      },
      other: {
        promoCodes: '/api/promo-codes'
      }
    }
  });
});

// Error Handler Middleware
app.use(errorHandler);

module.exports = app;