const crypto = require('crypto');
const { getDb } = require('../database/db');

function ensureCsrfToken(req, res, next) {
  if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(24).toString('hex');
  }
  res.locals.csrfToken = req.session.csrfToken;
  next();
}

function verifyCsrf(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  // Allow multipart uploads that carry _csrf in query/header
  const token = req.headers['x-csrf-token'] || req.body?._csrf || req.query?._csrf;
  if (!req.session?.csrfToken || !token || token !== req.session.csrfToken) {
    return res.status(403).json({ error: 'Invalid or missing CSRF token. Please refresh the page.' });
  }
  next();
}

function attachUser(req, res, next) {
  res.locals.user = null;
  if (!req.session?.userId) return next();

  try {
    const db = getDb();
    const user = db.prepare(`
      SELECT id, full_name, email, contact_number, address, role, is_active, created_at
      FROM users WHERE id = ?
    `).get(req.session.userId);

    if (user && user.is_active) {
      req.user = user;
      res.locals.user = user;
    } else {
      req.session.userId = null;
    }
  } catch (_) {}
  next();
}

function requireAuth(req, res, next) {
  if (!req.user) {
    if (req.originalUrl.startsWith('/api/')) {
      return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    }
    return res.redirect(`/login?next=${encodeURIComponent(req.originalUrl)}`);
  }
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user) {
    if (req.originalUrl.startsWith('/api/')) {
      return res.status(401).json({ error: 'Admin authentication required.' });
    }
    return res.redirect(`/login?next=${encodeURIComponent(req.originalUrl)}`);
  }
  if (req.user.role !== 'admin') {
    if (req.originalUrl.startsWith('/api/')) {
      return res.status(403).json({ error: 'Forbidden: Administrator access required.' });
    }
    return res.status(403).send('<h1>403 Forbidden</h1><p>Administrator access required.</p>');
  }
  next();
}

module.exports = { ensureCsrfToken, verifyCsrf, attachUser, requireAuth, requireAdmin };
