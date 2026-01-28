const mongoose = require('mongoose');

const cartSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false
  },
  sessionId: {
    type: String,
    required: false
  },
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  quantity: {
    type: Number,
    required: true,
    min: 1,
    default: 1
  },
  size: {
    type: String,
    required: false
  },
  color: {
    type: String,
    required: false
  },
  price: {
    type: Number,
    required: true
  },
  priceChanged: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

cartSchema.index({ user: 1, product: 1, size: 1, color: 1 });

cartSchema.index({ sessionId: 1, product: 1, size: 1, color: 1 });


module.exports = mongoose.model('Cart', cartSchema);