const express = require('express');
const mongoose = require('mongoose');
const Product = require('../models/Product');
const { Q } = require('../config/lab');

const router = express.Router();
const asyncRoute = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

function getReturnTo(value, fallback) {
  return value === '/' || value === fallback ? value : fallback;
}

function getRequestedQuantity(value) {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    return null;
  }
  const quantity = Number(value);
  return Number.isSafeInteger(quantity) ? quantity : null;
}

router.post('/add/:id', asyncRoute(async (req, res) => {
  const productUrl = `/products/${req.params.id}`;
  const returnTo = getReturnTo(req.body.returnTo, productUrl);
  if (!mongoose.isValidObjectId(req.params.id)) {
    req.flash('error', 'That product is unavailable.');
    return res.redirect(returnTo);
  }

  const product = await Product.findById(req.params.id);
  if (!product) {
    req.flash('error', 'That product is unavailable.');
    return res.redirect(returnTo);
  }
  if (product.stock < 1) {
    req.flash('error', `${product.name} is out of stock.`);
    return res.redirect(returnTo);
  }

  const requestedQuantity = getRequestedQuantity(req.body.quantity);
  if (!requestedQuantity || requestedQuantity < 1) {
    req.flash('error', 'Enter a whole quantity of at least 1.');
    return res.redirect(returnTo);
  }

  req.session.cart = Array.isArray(req.session.cart) ? req.session.cart : [];
  const item = req.session.cart.find((entry) => entry.productId === product.id);
  const nextQuantity = (item?.qty || 0) + requestedQuantity;

  if (nextQuantity > Q) {
    req.flash('error', `You can add at most ${Q} of ${product.name}.`);
    return res.redirect(returnTo);
  }
  if (nextQuantity > product.stock) {
    req.flash('error', `Only ${product.stock} of ${product.name} are in stock.`);
    return res.redirect(returnTo);
  }

  if (item) {
    item.qty = nextQuantity;
  } else {
    req.session.cart.push({ productId: product.id, qty: requestedQuantity });
  }
  req.flash('success', `${product.name} added to cart`);
  res.redirect(returnTo);
}));

module.exports = router;
