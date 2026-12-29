require('dotenv').config();

const path = require('path');
const express = require('express');
const storeRoutes = require('./routes/store');
const connectDatabase = require('./config/database');

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, 'public')));
app.use((req, res, next) => {
  res.locals.cartCount = 0;
  res.locals.flash = { success: [], error: [] };
  next();
});
app.use('/', storeRoutes);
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
