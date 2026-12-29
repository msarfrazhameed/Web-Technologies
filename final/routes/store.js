const express = require('express');

const router = express.Router();

router.get('/', (req, res) => {
  res.render('index', { title: 'The collection', products: [] });
});

router.get('/products/:id', (req, res) => {
  res.status(404).render('not-found', {
    title: 'Product not found',
    message: 'Product not found'
  });
});

module.exports = router;
