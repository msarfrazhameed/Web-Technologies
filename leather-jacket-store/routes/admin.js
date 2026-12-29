const express = require('express');
const bcrypt = require('bcryptjs');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Order = require('../models/Order');
const User = require('../models/User');
const upload = require('../middleware/upload');
const { requireAdminPage } = require('../middleware/auth');

const router = express.Router();
const asyncRoute = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
const slugify = (value) => String(value || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

router.get('/login', (req, res) => {
  if (req.session.user?.role === 'admin') return res.redirect('/admin');
  res.render('admin/login', { title: 'Admin sign in', error: null });
});
router.post('/login', asyncRoute(async (req, res) => {
  const user = await User.findOne({ email: String(req.body.email || '').toLowerCase().trim(), role: 'admin' });
  if (!user || !(await bcrypt.compare(req.body.password || '', user.passwordHash))) return res.status(401).render('admin/login', { title: 'Admin sign in', error: 'Email or password is incorrect.' });
  req.session.user = { id: user.id, name: user.name, email: user.email, role: user.role };
  res.redirect('/admin');
}));

router.use(requireAdminPage);
router.get('/', asyncRoute(async (req, res) => {
  const [products, categories, orders] = await Promise.all([Product.countDocuments(), Category.countDocuments(), Order.find().populate('customer', 'name email').sort('-createdAt').limit(6)]);
  res.render('admin/dashboard', { title: 'Admin dashboard', products, categories, orders });
}));

router.get('/products', asyncRoute(async (req, res) => res.render('admin/products', {
  title: 'Products', products: await Product.find().populate('category').sort('-createdAt'), categories: await Category.find().sort('name'), error: null
})));
router.post('/products', upload.single('image'), asyncRoute(async (req, res) => {
  const { name, description, price, category } = req.body;
  if (!name?.trim() || !description?.trim() || !Number.isFinite(Number(price)) || Number(price) < 0 || !category) {
    const products = await Product.find().populate('category');
    return res.status(400).render('admin/products', { title: 'Products', products, categories: await Category.find().sort('name'), error: 'Complete all required product fields with a valid price.' });
  }
  await Product.create({
    name: name.trim(), slug: `${slugify(name)}-${Date.now().toString().slice(-5)}`,
    description: description.trim(), price: Number(price), category,
    stock: Math.max(0, Number(req.body.stock) || 0), featured: req.body.featured === 'on',
    image: req.file ? `/uploads/${req.file.filename}` : '/images/jacket-placeholder.svg'
  });
  res.redirect('/admin/products');
}));
router.get('/products/:id/edit', asyncRoute(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).render('error', { title: 'Not found', message: 'That product no longer exists.' });
  res.render('admin/product-edit', { title: 'Edit product', product, categories: await Category.find().sort('name'), error: null });
}));
router.post('/products/:id/update', upload.single('image'), asyncRoute(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).render('error', { title: 'Not found', message: 'That product no longer exists.' });
  const { name, description, price, category } = req.body;
  if (!name?.trim() || !description?.trim() || !Number.isFinite(Number(price)) || Number(price) < 0 || !category) {
    return res.status(400).render('admin/product-edit', { title: 'Edit product', product, categories: await Category.find().sort('name'), error: 'Complete all required fields with a valid price.' });
  }
  product.name = name.trim();
  product.slug = `${slugify(name)}-${product.id.slice(-5)}`;
  product.description = description.trim();
  product.price = Number(price);
  product.category = category;
  product.stock = Math.max(0, Number(req.body.stock) || 0);
  product.featured = req.body.featured === 'on';
  if (req.file) product.image = `/uploads/${req.file.filename}`;
  await product.save();
  res.redirect('/admin/products');
}));
router.post('/products/:id/delete', asyncRoute(async (req, res) => {
  await Product.findByIdAndDelete(req.params.id);
  res.redirect('/admin/products');
}));
router.post('/products/:id/featured', asyncRoute(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (product) { product.featured = !product.featured; await product.save(); }
  res.redirect('/admin/products');
}));

router.get('/categories', asyncRoute(async (req, res) => res.render('admin/categories', { title: 'Categories', categories: await Category.find().sort('name'), error: null })));
router.post('/categories', asyncRoute(async (req, res) => {
  if (!req.body.name?.trim()) return res.status(400).render('admin/categories', { title: 'Categories', categories: await Category.find().sort('name'), error: 'Enter a category name.' });
  await Category.create({ name: req.body.name.trim(), slug: slugify(req.body.name), description: req.body.description || '' });
  res.redirect('/admin/categories');
}));
router.get('/categories/:id/edit', asyncRoute(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) return res.status(404).render('error', { title: 'Not found', message: 'That category no longer exists.' });
  res.render('admin/category-edit', { title: 'Edit category', category, error: null });
}));
router.post('/categories/:id/update', asyncRoute(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) return res.status(404).render('error', { title: 'Not found', message: 'That category no longer exists.' });
  if (!req.body.name?.trim()) return res.status(400).render('admin/category-edit', { title: 'Edit category', category, error: 'Enter a category name.' });
  category.name = req.body.name.trim();
  category.slug = slugify(category.name);
  category.description = req.body.description || '';
  await category.save();
  res.redirect('/admin/categories');
}));
router.post('/categories/:id/delete', asyncRoute(async (req, res) => {
  if (!(await Product.exists({ category: req.params.id }))) await Category.findByIdAndDelete(req.params.id);
  res.redirect('/admin/categories');
}));
router.get('/orders', asyncRoute(async (req, res) => res.render('admin/orders', { title: 'Orders', orders: await Order.find().populate('customer', 'name email').sort('-createdAt') })));
router.get('/orders/:id', asyncRoute(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('customer', 'name email');
  if (!order) return res.status(404).render('error', { title: 'Not found', message: 'That order could not be found.' });
  res.render('admin/order-details', { title: `Order ${order.id.slice(-6).toUpperCase()}`, order });
}));
router.post('/orders/:id/status', asyncRoute(async (req, res) => {
  const allowed = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
  if (allowed.includes(req.body.status)) await Order.findByIdAndUpdate(req.params.id, { status: req.body.status });
  res.redirect('/admin/orders');
}));
router.get('/password', (req, res) => res.render('admin/password', { title: 'Change password', error: null }));
router.post('/password', asyncRoute(async (req, res) => {
  const user = await User.findById(req.session.user.id);
  if (!user || !(await bcrypt.compare(req.body.currentPassword || '', user.passwordHash))) return res.status(400).render('admin/password', { title: 'Change password', error: 'Current password is incorrect.' });
  if (String(req.body.newPassword || '').length < 8) return res.status(400).render('admin/password', { title: 'Change password', error: 'New password must contain at least 8 characters.' });
  user.passwordHash = await bcrypt.hash(req.body.newPassword, 12);
  await user.save();
  req.session.notice = 'Password updated.';
  res.redirect('/admin/password');
}));

module.exports = router;
