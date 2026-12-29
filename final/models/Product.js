const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  slug: { type: String, required: true, trim: true, unique: true, lowercase: true },
  description: { type: String, required: true, trim: true, maxlength: 3000 },
  price: { type: Number, required: true, min: 0 },
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
  image: {
    type: String,
    default: '/images/jacket-placeholder.svg',
    match: [/^\/(images|uploads)\/[A-Za-z0-9._/-]+$/, 'Image must be a local path under /images or /uploads.']
  },
  featured: { type: Boolean, default: false },
  stock: { type: Number, min: 0, default: 10 },
  active: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Product', productSchema);
