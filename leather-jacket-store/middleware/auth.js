const jwt = require('jsonwebtoken');

function requireAdminPage(req, res, next) {
  if (req.session.user?.role === 'admin') return next();
  req.session.notice = 'Please sign in as an administrator.';
  res.redirect('/admin/login');
}

function requireApiUser(req, res, next) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ error: 'A bearer token is required.' });
  try {
    req.auth = jwt.verify(token, process.env.JWT_SECRET || 'development-only-jwt-secret');
    next();
  } catch {
    res.status(401).json({ error: 'The token is invalid or expired.' });
  }
}

function requireApiAdmin(req, res, next) {
  requireApiUser(req, res, () => {
    if (req.auth.role !== 'admin') return res.status(403).json({ error: 'Administrator access required.' });
    next();
  });
}

module.exports = { requireAdminPage, requireApiUser, requireApiAdmin };
