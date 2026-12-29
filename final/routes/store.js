const express = require('express');
const mongoose = require('mongoose');
const Product = require('../models/Product');
const { Q } = require('../config/lab');

const router = express.Router();
const asyncRoute = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

router.get('/', asyncRoute(async (req, res) => {
  const products = await Product.find().sort('name');
  res.render('index', { title: 'The collection', products });
}));

router.get('/products/:id', asyncRoute(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).render('not-found', {
      title: 'Product not found',
      message: 'Product not found'
    });
  }

  const product = await Product.findById(req.params.id);
  if (!product) {
    return res.status(404).render('not-found', {
      title: 'Product not found',
      message: 'Product not found'
    });
  }

  res.render('product', {
    title: product.name,
    product,
    maxQuantity: Math.min(Q, product.stock)
  });
}));

module.exports = router;
