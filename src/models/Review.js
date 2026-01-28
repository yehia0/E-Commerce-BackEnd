const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  rating: {
    type: Number,
    required: [true, 'Please provide rating'],
    min: 1,
    max: 5
  },
  comment: {
    type: String,
    required: [true, 'Please provide comment'],
    maxlength: 500
  },
  isApproved: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

reviewSchema.index({ user: 1, product: 1 }, { unique: true });

reviewSchema.statics.calculateAverageRating = async function(productId) {
  const stats = await this.aggregate([
    { 
      $match: { 
        product: new mongoose.Types.ObjectId(productId),
        isApproved: true 
      } 
    },
    {
      $group: {
        _id: '$product',
        averageRating: { $avg: '$rating' },
        reviewCount: { $sum: 1 }
      }
    }
  ]);

  try {
    const Product = mongoose.model('Product');
    if (stats.length > 0) {
      const rating = Math.round(stats[0].averageRating * 10) / 10;
      const reviewCount = stats[0].reviewCount;
      
      await Product.findByIdAndUpdate(productId, {
        rating: rating,
        reviewCount: reviewCount
      });
    } else {
      await Product.findByIdAndUpdate(productId, {
        rating: 0,
        reviewCount: 0
      });
    }
  } catch (error) {
    throw error;
  }
};

reviewSchema.post('save', async function() {
  await this.constructor.calculateAverageRating(this.product);
});

reviewSchema.post('findOneAndUpdate', async function(doc) {
  if (doc) {
    await doc.constructor.calculateAverageRating(doc.product);
  }
});

// Post hook for deleteOne - when deleting a specific document
reviewSchema.post('deleteOne', { document: true, query: false }, async function() {
  await this.constructor.calculateAverageRating(this.product);
});

// Post hook for findByIdAndDelete - when using findByIdAndDelete
reviewSchema.post('findByIdAndDelete', async function(doc) {
  if (doc) {
    await doc.constructor.calculateAverageRating(doc.product);
  }
});

// Post hook for findOneAndDelete
reviewSchema.post('findOneAndDelete', async function(doc) {
  if (doc) {
    await doc.constructor.calculateAverageRating(doc.product);
  }
});

// Pre hook for remove - old method compatibility
reviewSchema.pre('remove', async function() {
  // Hook for remove method
});

// Post hook for remove - old method compatibility
reviewSchema.post('remove', async function() {
  await this.constructor.calculateAverageRating(this.product);
});

module.exports = mongoose.model('Review', reviewSchema);