require('dotenv').config();

const mongoose = require('mongoose');
const Product = require('./models/Product');
const { P } = require('./config/lab');

const products = [
  {
    name: 'Roadhouse Moto',
    price: 28900,
    category: 'Moto',
    description: 'A road-ready silhouette with a close fit, sturdy hardware and a soft, lived-in finish.',
    stock: 12
  },
  {
    name: 'Switchback Racer',
    price: 31900,
    category: 'Racer',
    description: 'A clean racer-inspired jacket with a low-profile collar and comfortable everyday cut.',
    stock: 8
  },
  {
    name: 'Old Town Classic',
    price: 25900,
    category: 'Classic',
    description: 'A familiar button-front shape with considered details for seasons of regular wear.',
    stock: 10
  },
  {
    name: 'Nightshift Moto',
    price: 29900,
    category: 'Moto',
    description: 'An easy layer with an offset zip, practical pockets and a little after-dark attitude.',
    stock: 6
  },
  {
    name: 'Westbound Cafe Racer',
    price: 33500,
    category: 'Racer',
    description: 'Streamlined panels and a comfortable shoulder make this a natural daily companion.',
    stock: 9
  },
  {
    name: 'Heritage Flight',
    price: 34900,
    category: 'Classic',
    description: 'A relaxed, archival-inspired jacket with ribbed cuffs and a warm, versatile lining.',
    stock: 5
  },
  {
    name: 'Ironwood Double Rider',
    price: 38900,
    category: 'Moto',
    description: 'A confident double-rider profile finished with polished zips and reinforced seams.',
    stock: 4
  },
  {
    name: 'Cinder Track',
    price: 30500,
    category: 'Racer',
    description: 'A pared-back track jacket with a neat stand collar and a flexible, easy-wearing fit.',
    stock: 7
  },
  {
    name: 'Market Street Blazer',
    price: 36900,
    category: 'Classic',
    description: 'A tailored leather layer that pairs a clean front with subtle, useful pocketing.',
    stock: 3
  },
  {
    name: 'Blacktop Moto',
    price: 31500,
    category: 'Moto',
    description: 'A versatile moto jacket with an adjustable waist and hardware made for everyday use.',
    stock: 0
  },
  {
    name: 'Northline Racer',
    price: 32900,
    category: 'Racer',
    description: 'A quiet, streamlined design with a smooth zip front and an unrestrictive cut.',
    stock: 1
  },
  {
    name: 'Foundry Work Jacket',
    price: 27900,
    category: 'Classic',
    description: 'A practical workwear shape with generous pockets and a soft finish that wears in well.',
    stock: 11
  }
].map((product, index) => ({
  ...product,
  image: [
    '/images/leather_jacket.jpg',
    '/images/leather_jacket_3.jpg',
    '/images/Lestherjacket_2.jpg',
    '/images/leather_jacket_4.jpg'
  ][index % 4]
}));

async function seed() {
  if (products.length !== P) {
    throw new Error(`Seed data must contain exactly ${P} products.`);
  }
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is required. Copy .env.example to .env and configure it.');
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB');
  await Product.deleteMany({});
  await Product.insertMany(products);
  console.log(`Seed complete: inserted ${products.length} products.`);
}

seed()
  .catch((error) => {
    console.error(`Seed failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState) {
      await mongoose.disconnect();
    }
  });
