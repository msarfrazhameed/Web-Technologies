const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  price: { type: Number, required: true, min: 0 },
  category: {
    type: String,
    required: true,
    enum: ['Moto', 'Racer', 'Classic']
  },
  image: { type: String, default: '/images/jacket-placeholder.svg' },
  description: { type: String, default: '' },
  stock: { type: Number, min: 0, default: 10 }
}, { timestamps: true });

module.exports = mongoose.model('Product', productSchema);
