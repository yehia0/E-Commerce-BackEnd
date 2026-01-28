const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide product name'],
    trim: true
  },
  slug: {
    type: String,
    unique: true,
    lowercase: true
  },
  description: {
    type: String,
    required: [true, 'Please provide product description']
  },
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: true
  },
  subCategory: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'SubCategory'
  },
  price: {
    type: Number,
    required: [true, 'Please provide product price'],
    min: 0
  },
  oldPrice: {
    type: Number,
    min: 0
  },
  stock: {
    type: Number,
    required: [true, 'Please provide stock quantity'],
    min: 0,
    default: 0
  },
  sku: {
    type: String,
    required: true,
    unique: true
  },
  sizes: [{
    type: String,
    enum: ['XS', 'S', 'M', 'L', 'XL', 'XXL', '38', '39', '40', '41', '42', '43', '44', '45']
  }],
  colors: [{
    type: String
  }],
  images: [{
    type: String,
    required: true
  }],
  rating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5
  },
  reviewCount: {
    type: Number,
    default: 0
  },
  gender: {
    type: String,
    enum: ['men', 'women', 'unisex'],
    required: true,
    default: 'unisex'
  },
  isFeatured: {
    type: Boolean,
    default: false
  },
  isNewArrival: {
    type: Boolean,
    default: false
  },
  isActive: {
    type: Boolean,
    default: true
  },
  season: {
    type: String,
    enum: ['summer', 'winter', 'all-season'],
    default: 'all-season'
  },
  soldCount: {
    type: Number,
    default: 0
  },
  tags: [{
    type: String
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

productSchema.pre('save', async function() {
  if (this.isModified('name')) {
    this.slug = this.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') + 
      '-' + Date.now();
  }
});

productSchema.pre('save', async function() {
  if (!this.sku) {
    this.sku = 'URB-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5).toUpperCase();
  }
});

productSchema.virtual('isLowStock').get(function() {
  return this.stock > 0 && this.stock <= 3;
});

productSchema.virtual('isOutOfStock').get(function() {
  return this.stock === 0;
});

productSchema.virtual('status').get(function() {
  if (this.stock === 0) return 'out-of-stock';
  if (!this.isActive) return 'inactive';
  return 'active';
});

productSchema.index({ name: 'text', description: 'text', tags: 'text' });
productSchema.index({ category: 1, gender: 1, isActive: 1 });

productSchema.methods.decreaseStock = function(quantity) {
  if (this.stock >= quantity) {
    this.stock -= quantity;
    this.soldCount += quantity;
    return this.save();
  }
  throw new Error('Insufficient stock');
};

productSchema.methods.increaseStock = function(quantity) {
  this.stock += quantity;
  this.soldCount = Math.max(0, this.soldCount - quantity);
  return this.save();
};

productSchema.statics.getBestSellers = function(gender, limit = 8) {
  const query = { isActive: true, isFeatured: true };
  if (gender && gender !== 'all') {
    query.gender = gender;
  }
  return this.find(query)
    .sort({ soldCount: -1, rating: -1 })
    .limit(limit)
    .populate('category', 'name slug')
    .populate('subCategory', 'name slug');
};

productSchema.statics.getNewArrivals = function(gender, limit = 8) {
  const query = { isActive: true, isNewArrival: true };
  if (gender && gender !== 'all') {
    query.gender = gender;
  }
  return this.find(query)
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('category', 'name slug')
    .populate('subCategory', 'name slug');
};

module.exports = mongoose.model('Product', productSchema);