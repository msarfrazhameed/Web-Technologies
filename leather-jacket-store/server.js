require('dotenv').config();

const path = require('path');
const express = require('express');
const cors = require('cors');
const session = require('express-session');
const { MongoStore } = require('connect-mongo');
const connectDatabase = require('./config/database');
const storeRoutes = require('./routes/store');
const adminRoutes = require('./routes/admin');
const apiRoutes = require('./routes/api');

const app = express();
const port = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(cors({
  origin: process.env.ADMIN_ORIGIN || /^http:\/\/localhost:\d+$/,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
  name: 'jacket.sid',
  secret: process.env.SESSION_SECRET || 'development-only-secret',
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({
    mongoUrl: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/leather_jacket_store',
    collectionName: 'sessions'
  }),
  cookie: { httpOnly: true, sameSite: 'lax', maxAge: 1000 * 60 * 60 * 24 * 7 }
}));

app.use((req, res, next) => {
  res.locals.currentUser = req.session.user || null;
  res.locals.cartCount = Object.values(req.session.cart || {}).reduce((sum, qty) => sum + qty, 0);
  res.locals.notice = req.session.notice || null;
  delete req.session.notice;
  next();
});

app.use('/api', apiRoutes);
app.use('/admin', adminRoutes);
app.use('/', storeRoutes);
app.use((req, res) => res.status(404).render('error', { title: 'Not found', message: 'That page could not be found.' }));
app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status || (err.name === 'ValidationError' || err.name === 'CastError' ? 400 : err.code === 11000 ? 409 : 500);
  if (req.path.startsWith('/api/')) {
    return res.status(status).json({ error: err.message || 'Something went wrong.' });
  }
  res.status(status).render('error', {
    title: 'Something went wrong',
    message: process.env.NODE_ENV === 'production' ? 'Please try again.' : err.message
  });
});

connectDatabase()
  .then(() => app.listen(port, () => console.log(`Leather Jacket Store running at http://localhost:${port}`)))
  .catch((error) => {
    console.error('Could not connect to MongoDB:', error.message);
    process.exit(1);
  });
