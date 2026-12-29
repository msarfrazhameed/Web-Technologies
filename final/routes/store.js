const express = require('express');
const bcrypt = require('bcryptjs');
const Category = require('../models/Category');
const Product = require('../models/Product');
const User = require('../models/User');
const Order = require('../models/Order');

const router = express.Router();
const asyncRoute = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);

router.get('/', asyncRoute(async (req, res) => {
  const [featured, categories] = await Promise.all([
    Product.find({ active: true, featured: true }).populate('category').limit(4).sort('-createdAt'),
    Category.find().sort('name')
  ]);
  res.render('home', { title: 'Leather, made for the long way.', featured, categories });
}));

router.get('/shop', asyncRoute(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const filter = { active: true };
  if (req.query.q?.trim()) filter.name = { $regex: req.query.q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  if (req.query.category) {
    const category = await Category.findOne({ slug: req.query.category });
    if (category) filter.category = category._id;
    else filter.category = null;
  }
  const [products, count, categories] = await Promise.all([
    Product.find(filter).populate('category').sort('-featured -createdAt').skip((page - 1) * 9).limit(9),
    Product.countDocuments(filter),
    Category.find().sort('name')
  ]);
  res.render('shop', { title: 'Shop jackets', products, categories, page, pages: Math.ceil(count / 9), query: req.query });
}));

router.get('/products/:slug', asyncRoute(async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug, active: true }).populate('category');
  if (!product) return res.status(404).render('error', { title: 'Not found', message: 'That jacket is no longer available.' });
  res.render('product', { title: product.name, product });
}));

router.get('/register', (req, res) => res.render('account', { title: 'Create an account', mode: 'register', error: null }));
router.post('/register', asyncRoute(async (req, res) => {
  const { name, email, password } = req.body;
  if (!name?.trim() || !/^\S+@\S+\.\S+$/.test(email || '') || String(password || '').length < 8) {
    return res.status(400).render('account', { title: 'Create an account', mode: 'register', error: 'Enter your name, a valid email, and a password with at least 8 characters.' });
  }
  if (await User.exists({ email: email.toLowerCase().trim() })) return res.status(409).render('account', { title: 'Create an account', mode: 'register', error: 'That email is already registered.' });
  const user = await User.create({ name: name.trim(), email, passwordHash: await bcrypt.hash(password, 12) });
  req.session.user = { id: user.id, name: user.name, email: user.email, role: user.role };
  req.session.notice = 'Welcome to the store.';
  res.redirect('/shop');
}));
router.get('/login', (req, res) => res.render('account', { title: 'Sign in', mode: 'login', error: null }));
router.post('/login', asyncRoute(async (req, res) => {
  const user = await User.findOne({ email: String(req.body.email || '').toLowerCase().trim() });
  if (!user || !(await bcrypt.compare(req.body.password || '', user.passwordHash))) {
    return res.status(401).render('account', { title: 'Sign in', mode: 'login', error: 'Email or password is incorrect.' });
  }
  req.session.user = { id: user.id, name: user.name, email: user.email, role: user.role };
  res.redirect(user.role === 'admin' ? '/admin' : '/shop');
}));
router.post('/logout', (req, res) => req.session.destroy(() => res.redirect('/')));

router.get('/cart', asyncRoute(async (req, res) => {
  const cart = req.session.cart || {};
  const products = await Product.find({ _id: { $in: Object.keys(cart) }, active: true });
  const items = products.map((product) => ({ product, quantity: cart[product.id] }));
  const total = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  res.render('cart', { title: 'Your bag', items, total });
}));
router.post('/cart/:id', asyncRoute(async (req, res) => {
  const product = await Product.findOne({ _id: req.params.id, active: true });
  if (!product) return res.status(404).render('error', { title: 'Not found', message: 'That jacket is unavailable.' });
  req.session.cart ||= {};
  const quantity = Math.max(1, Math.min(20, parseInt(req.body.quantity, 10) || 1));
  req.session.cart[product.id] = Math.min(product.stock, (req.session.cart[product.id] || 0) + quantity);
  req.session.notice = 'Added to your bag.';
  res.redirect('/cart');
}));
router.post('/cart/:id/remove', (req, res) => {
  if (req.session.cart) delete req.session.cart[req.params.id];
  res.redirect('/cart');
});
router.post('/checkout', asyncRoute(async (req, res) => {
  if (!req.session.user) {
    req.session.notice = 'Sign in to place your order.';
    return res.redirect('/login');
  }
  if (!req.body.shippingAddress?.trim()) {
    req.session.notice = 'Please enter a delivery address.';
    return res.redirect('/cart');
  }
  const cart = req.session.cart || {};
  const products = await Product.find({ _id: { $in: Object.keys(cart) }, active: true });
  if (!products.length) {
    req.session.notice = 'Your bag is empty.';
    return res.redirect('/shop');
  }
  for (const product of products) {
    if (product.stock < cart[product.id]) {
      req.session.notice = `${product.name} does not have enough stock. Please update your bag.`;
      return res.redirect('/cart');
    }
  }
  const items = products.map((product) => ({ product: product._id, name: product.name, price: product.price, quantity: cart[product.id] }));
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const order = await Order.create({ customer: req.session.user.id, items, total, shippingAddress: req.body.shippingAddress.trim() });
  await Promise.all(products.map((product) => {
    product.stock -= cart[product.id];
    return product.save();
  }));
  req.session.cart = {};
  req.session.notice = `Order ${order.id.slice(-6).toUpperCase()} placed.`;
  res.redirect('/shop');
}));
router.get('/account/orders', asyncRoute(async (req, res) => {
  if (!req.session.user) return res.redirect('/login');
  const orders = await Order.find({ customer: req.session.user.id }).sort('-createdAt');
  res.render('orders', { title: 'Your orders', orders });
}));

module.exports = router;
