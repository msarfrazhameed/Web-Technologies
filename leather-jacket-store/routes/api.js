const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Order = require('../models/Order');
const { requireApiUser, requireApiAdmin } = require('../middleware/auth');

const router = express.Router();
const statuses = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
const tokenFor = (user) => jwt.sign(
  { sub: user.id, role: user.role, name: user.name, email: user.email },
  process.env.JWT_SECRET || 'development-only-jwt-secret',
  { expiresIn: '7d' }
);
const slugify = (value) => String(value || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const asyncRoute = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
const publicProduct = (query) => query.populate('category', 'name slug');

router.get('/health', (req, res) => res.json({ status: 'ok', service: 'leather-jacket-store-api' }));

router.post('/auth/register', asyncRoute(async (req, res) => {
  const { name, email, password } = req.body;
  if (!name?.trim() || !/^\S+@\S+\.\S+$/.test(email || '') || String(password || '').length < 8) {
    return res.status(400).json({ error: 'Name, valid email and password (at least 8 characters) are required.' });
  }
  if (await User.exists({ email: email.toLowerCase().trim() })) return res.status(409).json({ error: 'An account with that email already exists.' });
  const user = await User.create({ name: name.trim(), email, passwordHash: await bcrypt.hash(password, 12) });
  res.status(201).json({ token: tokenFor(user), user: { id: user.id, name: user.name, email: user.email, role: user.role } });
}));

async function login(req, res, role) {
  const user = await User.findOne({ email: String(req.body.email || '').toLowerCase().trim() });
  if (!user || (role && user.role !== role) || !(await bcrypt.compare(req.body.password || '', user.passwordHash))) {
    return res.status(401).json({ error: 'Email or password is incorrect.' });
  }
  res.json({ token: tokenFor(user), user: { id: user.id, name: user.name, email: user.email, role: user.role } });
}

router.post('/auth/login', asyncRoute((req, res) => login(req, res)));
router.post('/admin/login', asyncRoute((req, res) => login(req, res, 'admin')));
router.get('/auth/me', requireApiUser, asyncRoute(async (req, res) => {
  const user = await User.findById(req.auth.sub).select('name email role');
  if (!user) return res.status(401).json({ error: 'Account no longer exists.' });
  res.json({ user });
}));
router.patch('/auth/password', requireApiUser, asyncRoute(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.auth.sub);
  if (!user || !(await bcrypt.compare(currentPassword || '', user.passwordHash))) return res.status(400).json({ error: 'Current password is incorrect.' });
  if (String(newPassword || '').length < 8) return res.status(400).json({ error: 'New password must be at least 8 characters.' });
  user.passwordHash = await bcrypt.hash(newPassword, 12);
  await user.save();
  res.json({ message: 'Password updated.' });
}));

router.get('/categories', asyncRoute(async (req, res) => res.json(await Category.find().sort('name'))));
router.get('/products', asyncRoute(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(48, Math.max(1, parseInt(req.query.limit, 10) || 12));
  const filter = { active: true };
  if (req.query.category) {
    const category = await Category.findOne({ slug: req.query.category });
    if (!category) return res.json({ items: [], page, pages: 0, total: 0 });
    filter.category = category._id;
  }
  if (req.query.featured === 'true') filter.featured = true;
  if (req.query.q?.trim()) filter.name = { $regex: req.query.q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  if (req.query.minPrice || req.query.maxPrice) filter.price = {};
  if (req.query.minPrice && Number.isFinite(Number(req.query.minPrice))) filter.price.$gte = Number(req.query.minPrice);
  if (req.query.maxPrice && Number.isFinite(Number(req.query.maxPrice))) filter.price.$lte = Number(req.query.maxPrice);
  const [items, total] = await Promise.all([
    publicProduct(Product.find(filter).sort({ featured: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit)),
    Product.countDocuments(filter)
  ]);
  res.json({ items, page, pages: Math.ceil(total / limit), total });
}));
router.get('/products/:id', asyncRoute(async (req, res) => {
  const product = await publicProduct(Product.findOne({ $or: [{ slug: req.params.id }, ...(req.params.id.match(/^[a-f\d]{24}$/i) ? [{ _id: req.params.id }] : [])], active: true }));
  if (!product) return res.status(404).json({ error: 'Product not found.' });
  res.json(product);
}));

router.post('/orders', requireApiUser, asyncRoute(async (req, res) => {
  const { items, shippingAddress } = req.body;
  if (!Array.isArray(items) || !items.length || !shippingAddress?.trim()) return res.status(400).json({ error: 'Order items and shipping address are required.' });
  if (items.some((item) => !Number.isInteger(Number(item.quantity)) || Number(item.quantity) < 1 || Number(item.quantity) > 20)) return res.status(400).json({ error: 'Each quantity must be between 1 and 20.' });
  const merged = new Map();
  for (const item of items) merged.set(String(item.productId), (merged.get(String(item.productId)) || 0) + Number(item.quantity));
  const products = await Product.find({ _id: { $in: [...merged.keys()] }, active: true });
  if (products.length !== merged.size) return res.status(400).json({ error: 'One or more products are unavailable.' });
  for (const product of products) if (product.stock < merged.get(product.id)) return res.status(400).json({ error: `${product.name} does not have enough stock.` });
  const orderItems = products.map((product) => ({ product: product._id, name: product.name, price: product.price, quantity: merged.get(product.id) }));
  const total = orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const order = await Order.create({ customer: req.auth.sub, items: orderItems, total, shippingAddress: shippingAddress.trim() });
  await Promise.all(products.map((product) => {
    product.stock -= merged.get(product.id);
    return product.save();
  }));
  res.status(201).json(order);
}));
router.get('/orders/mine', requireApiUser, asyncRoute(async (req, res) => {
  res.json(await Order.find({ customer: req.auth.sub }).sort({ createdAt: -1 }));
}));

router.use('/admin', requireApiAdmin);
router.patch('/admin/auth/password', asyncRoute(async (req, res) => {
  const user = await User.findById(req.auth.sub);
  if (!user || !(await bcrypt.compare(req.body.currentPassword || '', user.passwordHash))) return res.status(400).json({ error: 'Current password is incorrect.' });
  if (String(req.body.newPassword || '').length < 8) return res.status(400).json({ error: 'New password must be at least 8 characters.' });
  user.passwordHash = await bcrypt.hash(req.body.newPassword, 12);
  await user.save();
  res.json({ message: 'Password updated.' });
}));
router.get('/admin/dashboard', asyncRoute(async (req, res) => {
  const [products, categories, orders, customers] = await Promise.all([
    Product.countDocuments(), Category.countDocuments(), Order.countDocuments({}), User.countDocuments({ role: 'customer' })
  ]);
  res.json({ products, categories, orders, customers });
}));
router.get('/admin/products', asyncRoute(async (req, res) => res.json(await Product.find().populate('category', 'name').sort('-createdAt'))));
router.post('/admin/products', asyncRoute(async (req, res) => {
  const { name, description, price, category, stock } = req.body;
  if (!name?.trim() || !description?.trim() || !Number.isFinite(Number(price)) || Number(price) < 0 || !category) return res.status(400).json({ error: 'Name, description, valid price and category are required.' });
  const product = await Product.create({ ...req.body, slug: slugify(req.body.slug || name), price: Number(price), stock: Math.max(0, Number(stock) || 0) });
  res.status(201).json(await product.populate('category', 'name'));
}));
router.put('/admin/products/:id', asyncRoute(async (req, res) => {
  const data = { ...req.body };
  if (data.name) data.slug = slugify(data.slug || data.name);
  if (data.price !== undefined && (!Number.isFinite(Number(data.price)) || Number(data.price) < 0)) return res.status(400).json({ error: 'Price must be zero or higher.' });
  if (data.price !== undefined) data.price = Number(data.price);
  const product = await Product.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true }).populate('category', 'name');
  if (!product) return res.status(404).json({ error: 'Product not found.' });
  res.json(product);
}));
router.delete('/admin/products/:id', asyncRoute(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found.' });
  res.json({ message: 'Product deleted.' });
}));
router.get('/admin/categories', asyncRoute(async (req, res) => res.json(await Category.find().sort('name'))));
router.post('/admin/categories', asyncRoute(async (req, res) => {
  if (!req.body.name?.trim()) return res.status(400).json({ error: 'Category name is required.' });
  const category = await Category.create({ name: req.body.name.trim(), slug: slugify(req.body.slug || req.body.name), description: req.body.description || '' });
  res.status(201).json(category);
}));
router.put('/admin/categories/:id', asyncRoute(async (req, res) => {
  const data = { ...req.body };
  if (data.name) data.slug = slugify(data.slug || data.name);
  const category = await Category.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true });
  if (!category) return res.status(404).json({ error: 'Category not found.' });
  res.json(category);
}));
router.delete('/admin/categories/:id', asyncRoute(async (req, res) => {
  if (await Product.exists({ category: req.params.id })) return res.status(409).json({ error: 'Move or delete this category’s products first.' });
  const category = await Category.findByIdAndDelete(req.params.id);
  if (!category) return res.status(404).json({ error: 'Category not found.' });
  res.json({ message: 'Category deleted.' });
}));
router.get('/admin/orders', asyncRoute(async (req, res) => res.json(await Order.find().populate('customer', 'name email').sort('-createdAt'))));
router.patch('/admin/orders/:id/status', asyncRoute(async (req, res) => {
  if (!statuses.includes(req.body.status)) return res.status(400).json({ error: 'Choose a valid order status.' });
  const order = await Order.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true }).populate('customer', 'name email');
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  res.json(order);
}));

module.exports = router;
