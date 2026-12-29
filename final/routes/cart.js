const express = require('express');
const mongoose = require('mongoose');
const Product = require('../models/Product');
const { Q, T, SHIPPING_COST } = require('../config/lab');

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

function getUpdateQuantity(value) {
  if (typeof value !== 'string' || !/^-?\d+$/.test(value)) {
    return null;
  }
  const quantity = Number(value);
  return Number.isSafeInteger(quantity) ? quantity : null;
}

router.get('/', asyncRoute(async (req, res) => {
  const cart = Array.isArray(req.session.cart) ? req.session.cart : [];
  const productIds = cart.map((item) => item.productId);
  const products = await Product.find({ _id: { $in: productIds } });
  const productsById = new Map(products.map((product) => [product.id, product]));
  const staleItems = cart.filter((entry) => !productsById.has(entry.productId));
  if (staleItems.length) {
    req.session.cart = cart.filter((entry) => productsById.has(entry.productId));
    const message = 'A product deleted from the catalog was removed from your cart.';
    req.flash('error', message);
    res.locals.flash.error.unshift(...req.flash('error'));
  }
  const items = cart.flatMap((entry) => {
    const product = productsById.get(entry.productId);
    return product ? [{
      product,
      qty: entry.qty,
      lineTotal: product.price * entry.qty,
      maxQuantity: Math.min(Q, product.stock)
    }] : [];
  });
  res.locals.cartCount = items.reduce((total, item) => total + item.qty, 0);
  const subtotal = items.reduce((total, item) => total + item.lineTotal, 0);
  const isFreeShipping = subtotal >= T;
  const shipping = isFreeShipping ? 0 : SHIPPING_COST;
  const grandTotal = subtotal + shipping;

  res.render('cart', {
    title: 'Your cart',
    items,
    subtotal,
    shipping,
    grandTotal,
    isFreeShipping,
    amountToFreeShipping: Math.max(0, T - subtotal)
  });
}));

router.post('/update/:id', asyncRoute(async (req, res) => {
  const cart = Array.isArray(req.session.cart) ? req.session.cart : [];
  const item = cart.find((entry) => entry.productId === req.params.id);
  if (!item) {
    req.flash('error', 'That item is not in your cart.');
    return res.redirect('/cart');
  }

  const quantity = getUpdateQuantity(req.body.quantity);
  if (quantity === null) {
    req.flash('error', 'Enter a whole quantity.');
    return res.redirect('/cart');
  }
  if (quantity <= 0) {
    req.session.cart = cart.filter((entry) => entry.productId !== req.params.id);
    req.flash('success', 'Item removed from your cart.');
    return res.redirect('/cart');
  }
  if (!mongoose.isValidObjectId(req.params.id)) {
    req.flash('error', 'That product is unavailable.');
    return res.redirect('/cart');
  }

  const product = await Product.findById(req.params.id);
  if (!product) {
    req.session.cart = cart.filter((entry) => entry.productId !== req.params.id);
    req.flash('error', 'A product deleted from the catalog was removed from your cart.');
    return res.redirect('/cart');
  }
  if (quantity > Q) {
    req.flash('error', `You can add at most ${Q} of ${product.name}.`);
    return res.redirect('/cart');
  }
  if (quantity > product.stock) {
    req.flash('error', `Only ${product.stock} of ${product.name} are in stock.`);
    return res.redirect('/cart');
  }

  item.qty = quantity;
  req.flash('success', 'Cart quantity updated.');
  res.redirect('/cart');
}));

router.post('/remove/:id', (req, res) => {
  const cart = Array.isArray(req.session.cart) ? req.session.cart : [];
  req.session.cart = cart.filter((entry) => entry.productId !== req.params.id);
  req.flash('success', 'Item removed from your cart.');
  res.redirect('/cart');
});

router.post('/clear', (req, res) => {
  req.session.cart = [];
  req.flash('success', 'Your cart has been cleared.');
  res.redirect('/cart');
});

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
