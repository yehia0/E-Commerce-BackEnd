const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  order: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    required: true
  },
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  productName: {
    type: String,
    required: true
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  quantity: {
    type: Number,
    required: true,
    min: 1
  },
  size: {
    type: String,
    required: false  
  },
  color: {
    type: String,
    required: false  
  },
  subtotal: {
    type: Number,
    required: false, 
    min: 0
  }
}, {
  timestamps: true
});

orderItemSchema.pre('save', function() {
  if (!this.subtotal) {
    this.subtotal = this.price * this.quantity;
  }
});

module.exports = mongoose.model('OrderItem', orderItemSchema);