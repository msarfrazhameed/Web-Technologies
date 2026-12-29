module.exports = (req, res, next) => {
  const cart = Array.isArray(req.session.cart) ? req.session.cart : [];
  res.locals.cartCount = cart.reduce((total, item) => {
    return total + (Number.isInteger(item.qty) && item.qty > 0 ? item.qty : 0);
  }, 0);
  res.locals.flash = {
    success: req.flash('success'),
    error: req.flash('error')
  };
  next();
};
