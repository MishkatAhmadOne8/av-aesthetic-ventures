const crypto = require('crypto');
const env = require('../config/env');
const { getDb } = require('../database/db');
const { cleanText, isValidEmail } = require('../utils/validators');

exports.listBlogs = (req, res) => {
  const db = getDb();
  const category = cleanText(req.query.category || '', 80);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const where = ['is_published = 1'];
  const params = [];
  if (category) {
    where.push('category = ?');
    params.push(category);
  }
  const blogs = db.prepare(`
    SELECT id, title, slug, excerpt, featured_image, featured_image_alt, author, category, tags, published_at
    FROM blogs
    WHERE ${where.join(' AND ')}
    ORDER BY published_at DESC, id DESC
    LIMIT ?
  `).all(...params, limit);
  res.json({ blogs });
};

exports.getBlogBySlug = (req, res) => {
  const db = getDb();
  const blog = db.prepare('SELECT * FROM blogs WHERE slug = ? AND is_published = 1').get(req.params.slug);
  if (!blog) return res.status(404).json({ error: 'Article not found.' });

  const related = db.prepare(`
    SELECT id, title, slug, excerpt, featured_image, featured_image_alt, author, category, published_at
    FROM blogs
    WHERE is_published = 1 AND id != ?
    ORDER BY published_at DESC
    LIMIT 3
  `).all(blog.id);

  res.json({ blog, related });
};

exports.subscribeNewsletter = (req, res) => {
  const email = cleanText(req.body.email || '', 150).toLowerCase();
  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  const db = getDb();
  db.prepare(`
    INSERT INTO newsletter_subscribers (email, status) VALUES (?, 'subscribed')
    ON CONFLICT(email) DO UPDATE SET status = 'subscribed'
  `).run(email);
  res.json({ message: 'Subscribed! Welcome to AV — Aesthetic Ventures.' });
};

exports.submitContact = (req, res) => {
  const name = cleanText(req.body.name || '', 100);
  const email = cleanText(req.body.email || '', 150).toLowerCase();
  const subject = cleanText(req.body.subject || '', 150);
  const message = cleanText(req.body.message || '', 2000);

  if (!name || !isValidEmail(email) || !message || message.length < 10) {
    return res.status(400).json({ error: 'Please provide your name, a valid email, and a message (min 10 chars).' });
  }

  const db = getDb();
  db.prepare(`
    INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)
  `).run(name, email, subject, message);
  res.status(201).json({ message: 'Message received. Our support team will respond within 24 hours.' });
};

exports.saveCookieConsent = (req, res) => {
  const essential = 1;
  const analytics = req.body.analytics ? 1 : 0;
  const marketing = req.body.marketing ? 1 : 0;
  let consentId = cleanText(req.cookies?.av_consent_id || '', 64);
  if (!consentId) {
    consentId = crypto.randomBytes(16).toString('hex');
  }

  const ipHash = crypto.createHash('sha256').update(req.ip || 'unknown').digest('hex').slice(0, 24);
  const ua = cleanText(req.headers['user-agent'] || '', 200);
  const db = getDb();

  db.prepare(`
    INSERT INTO cookie_consents (consent_id, user_id, essential, analytics, marketing, ip_hash, user_agent)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(consent_id) DO UPDATE SET
      user_id = COALESCE(excluded.user_id, cookie_consents.user_id),
      analytics = excluded.analytics,
      marketing = excluded.marketing,
      updated_at = CURRENT_TIMESTAMP
  `).run(consentId, req.user ? req.user.id : null, essential, analytics, marketing, ipHash, ua);

  const prefs = JSON.stringify({ essential: true, analytics: Boolean(analytics), marketing: Boolean(marketing), consentId });
  res.cookie('av_consent_id', consentId, { maxAge: 365 * 24 * 60 * 60 * 1000, httpOnly: true, secure: env.COOKIE_SECURE, sameSite: 'lax' });
  res.cookie('av_cookie_prefs', prefs, { maxAge: 365 * 24 * 60 * 60 * 1000, httpOnly: false, secure: env.COOKIE_SECURE, sameSite: 'lax' });
  res.json({ message: 'Cookie preferences saved.', preferences: { essential: true, analytics: Boolean(analytics), marketing: Boolean(marketing) } });
};

exports.submitPrivacyRequest = (req, res) => {
  const email = cleanText((req.user?.email || req.body.email || ''), 150).toLowerCase();
  const requestType = cleanText(req.body.request_type || 'access', 30);
  const details = cleanText(req.body.details || '', 1500);

  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'Valid email address is required.' });
  }
  if (!['access', 'export', 'deletion', 'rectification'].includes(requestType)) {
    return res.status(400).json({ error: 'Invalid privacy request type.' });
  }

  const db = getDb();
  const result = db.prepare(`
    INSERT INTO user_privacy_requests (user_id, email, request_type, details, status)
    VALUES (?, ?, ?, ?, 'pending')
  `).run(req.user ? req.user.id : null, email, requestType, details);

  res.status(201).json({
    message: `Your GDPR ${requestType} request (#${result.lastInsertRowid}) has been logged.`,
    request_id: result.lastInsertRowid
  });
};

exports.exportMyData = (req, res) => {
  const db = getDb();
  const profile = db.prepare('SELECT id, full_name, email, contact_number, address, role, created_at FROM users WHERE id = ?').get(req.user.id);
  const orders = db.prepare('SELECT order_number, total_amount, order_status, shipping_address, created_at FROM orders WHERE user_id = ?').all(req.user.id);
  const reviews = db.prepare('SELECT product_id, rating, title, comment, created_at FROM reviews WHERE user_id = ?').all(req.user.id);
  const privacyRequests = db.prepare('SELECT id, request_type, status, created_at FROM user_privacy_requests WHERE user_id = ?').all(req.user.id);

  res.setHeader('Content-Disposition', 'attachment; filename="av-my-data-export.json"');
  res.json({ exported_at: new Date().toISOString(), profile, orders, reviews, privacyRequests });
};
