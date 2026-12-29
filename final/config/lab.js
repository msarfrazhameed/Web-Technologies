const N = 39;

module.exports = {
  N,
  P: (N % 5) + 8,
  Q: (N % 5) + 3,
  T: N * 100,
  SHIPPING_COST: 200
};
