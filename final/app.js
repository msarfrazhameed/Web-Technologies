require('dotenv').config();

const path = require('path');
const express = require('express');
const storeRoutes = require('./routes/store');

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

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Hide & Heritage is running at http://localhost:${port}`);
});
