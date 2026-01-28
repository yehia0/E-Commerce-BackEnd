const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  orderId: {
    type: String,
    unique: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'preparing', 'ready', 'shipped', 'delivered', 'cancelled', 'refused', 'return-requested', 'returned'],
    default: 'pending'
  },
  totalAmount: {
    type: Number,
    required: true,
    min: 0
  },
  shippingCost: {
    type: Number,
    default: 0,
    min: 0
  },
  discount: {
    type: Number,
    default: 0,
    min: 0
  },
  finalAmount: {
    type: Number,
    required: true,
    min: 0
  },
  paymentMethod: {
    type: String,
    enum: ['cash'],
    default: 'cash'
  },
  shippingAddress: {
    addressLine: {
      type: String,
      required: true
    },
    city: {
      type: String,
      required: true
    },
    state: {
      type: String,
      required: true
    },
    type: {
      type: String,
      enum: ['home', 'office', 'other'],
      default: 'home'
    }
  },
  phone: {
    type: String,
    required: true
  },
  notes: {
    type: String
  },
  returnRequest: {
    requested: {
      type: Boolean,
      default: false
    },
    requestedAt: {
      type: Date
    },
    reason: {
      type: String
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending'
    },
    adminResponse: {
      type: String
    },
    adminResponseAt: {
      type: Date
    }
  },
  deliveredAt: {
    type: Date
  },
  cancelledAt: {
    type: Date
  }
}, {
  timestamps: true
});

orderSchema.pre('save', async function() {
  if (this.isNew) {
    const count = await this.constructor.countDocuments();
    this.orderId = 'ORD' + String(count + 1).padStart(6, '0');
  }
});

orderSchema.pre('save', async function() {
  if (this.isModified('status')) {
    if (this.status === 'delivered') {
      this.deliveredAt = new Date();
    } else if (this.status === 'cancelled' || this.status === 'refused') {
      this.cancelledAt = new Date();
    }
  }
});

module.exports = mongoose.model('Order', orderSchema);