require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Category = require('./models/Category');
const Product = require('./models/Product');
const Order = require('./models/Order');

async function seed() {
  if (process.env.SEED_CONFIRM !== 'YES') {
    console.error('DESTRUCTIVE OPERATION BLOCKED: this seed clears existing users, categories, products, and orders in the configured database.');
    console.error('Review MONGODB_URI and make a backup. To proceed intentionally, run with SEED_CONFIRM=YES.');
    process.exitCode = 1;
    return;
  }

  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/leather_jacket_store');
  console.warn(`WARNING: clearing users, categories, products and orders from database "${mongoose.connection.name}".`);
  await Promise.all([User.deleteMany({}), Category.deleteMany({}), Product.deleteMany({}), Order.deleteMany({})]);

  const adminEmail = process.env.ADMIN_EMAIL || 'admin@leatherstore.local';
  const adminPassword = process.env.ADMIN_PASSWORD || 'ChangeMe123!';
  const categories = await Category.insertMany([
    { name: 'Moto', slug: 'moto', description: 'Confident lines with a road-ready edge.' },
    { name: 'Racer', slug: 'racer', description: 'Clean silhouettes with a streamlined feel.' },
    { name: 'Classic', slug: 'classic', description: 'Everyday shapes with timeless character.' }
  ]);
  const image = '/images/jacket-placeholder.svg';
  await Product.insertMany([
    { name: 'The Roadhouse Moto', slug: 'roadhouse-moto', description: 'A classic moto silhouette with an easy, lived-in attitude. Designed as a versatile layer for cool evenings and open roads.', price: 289, category: categories[0]._id, image, featured: true, stock: 12 },
    { name: 'The Switchback Racer', slug: 'switchback-racer', description: 'A clean racer-inspired jacket with understated details and a comfortable everyday fit.', price: 319, category: categories[1]._id, image, featured: true, stock: 8 },
    { name: 'The Old Town Classic', slug: 'old-town-classic', description: 'A familiar shape with considered details, made to feel right season after season.', price: 259, category: categories[2]._id, image, featured: true, stock: 10 },
    { name: 'The Nightshift Moto', slug: 'nightshift-moto', description: 'A little attitude, a lot of versatility. An everyday moto jacket that wears in beautifully.', price: 299, category: categories[0]._id, image, featured: true, stock: 6 }
  ]);
  await User.create([
    { name: 'Store Admin', email: adminEmail, passwordHash: await bcrypt.hash(adminPassword, 12), role: 'admin' },
    { name: 'Demo Customer', email: 'customer@leatherstore.local', passwordHash: await bcrypt.hash('Customer123!', 12), role: 'customer' }
  ]);
  console.log('Seed complete.');
  console.log(`Admin: ${adminEmail} (password is configured with ADMIN_PASSWORD)`);
  console.log('Customer: customer@leatherstore.local / Customer123!');
}

seed()
  .catch((error) => { console.error(error); process.exitCode = 1; })
  .finally(async () => { if (mongoose.connection.readyState) await mongoose.disconnect(); });
