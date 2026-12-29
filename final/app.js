require('dotenv').config();

const path = require('path');
const express = require('express');
const session = require('express-session');
const connectFlash = require('connect-flash');
const storeRoutes = require('./routes/store');
const cartRoutes = require('./routes/cart');
const cartAndFlash = require('./middleware/cartAndFlash');
const requestLogger = require('./middleware/requestLogger');
const connectDatabase = require('./config/database');

const app = express();

if (!process.env.SESSION_SECRET) {
  console.error('SESSION_SECRET is required. Copy .env.example to .env and configure it.');
  process.exit(1);
}

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: false }));
app.use(requestLogger);
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 60 * 60 * 1000
  }
}));
app.use(connectFlash());
app.use(cartAndFlash);
app.use('/', storeRoutes);
app.use('/cart', cartRoutes);
app.use((req, res) => {
  res.status(404).render('not-found', {
    title: 'Page not found',
    message: 'Page not found'
  });
});
app.use((error, req, res, next) => {
  console.error(error);
  if (res.headersSent) {
    return next(error);
  }
  res.status(500).render('error', { title: 'Something went wrong' });
});

const port = process.env.PORT || 3000;
connectDatabase()
  .then(() => app.listen(port, () => {
    console.log(`Hide & Heritage is running at http://localhost:${port}`);
  }))
  .catch((error) => {
    console.error(`Could not connect to MongoDB: ${error.message}`);
    process.exit(1);
  });
