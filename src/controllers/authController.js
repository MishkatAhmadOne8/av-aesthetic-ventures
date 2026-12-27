const bcrypt = require('bcryptjs');
const { getDb } = require('../database/db');
const { cleanText, isValidEmail, isStrongPassword } = require('../utils/validators');

function mergeGuestCartToUser(db, sessionId, userId) {
  if (!sessionId || !userId) return;
  const guestCart = db.prepare('SELECT id FROM carts WHERE session_id = ? AND user_id IS NULL').get(sessionId);
  if (!guestCart) return;

  let userCart = db.prepare('SELECT id FROM carts WHERE user_id = ?').get(userId);
  if (!userCart) {
    db.prepare('UPDATE carts SET user_id = ?, session_id = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(userId, guestCart.id);
    return;
  }

  const guestItems = db.prepare('SELECT product_id, quantity FROM cart_items WHERE cart_id = ?').all(guestCart.id);
  const upsert = db.prepare(`
    INSERT INTO cart_items (cart_id, product_id, quantity) VALUES (?, ?, ?)
    ON CONFLICT(cart_id, product_id) DO UPDATE SET quantity = quantity + excluded.quantity
  `);
  for (const item of guestItems) {
    upsert.run(userCart.id, item.product_id, item.quantity);
  }
  db.prepare('DELETE FROM carts WHERE id = ?').run(guestCart.id);
}

exports.register = (req, res) => {
  const fullName = cleanText(req.body.full_name, 100);
  const email = cleanText(req.body.email, 150).toLowerCase();
  const contactNumber = cleanText(req.body.contact_number, 30);
  const address = cleanText(req.body.address, 300);
  const password = String(req.body.password || '');

  if (!fullName || fullName.length < 2) {
    return res.status(400).json({ error: 'Full name is required (at least 2 characters).' });
  }
  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }
  if (!contactNumber || contactNumber.length < 6) {
    return res.status(400).json({ error: 'Please provide a valid contact number.' });
  }
  if (!address || address.length < 5) {
    return res.status(400).json({ error: 'Please provide a valid shipping address.' });
  }
  if (!isStrongPassword(password)) {
    return res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
  }

  const db = getDb();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const passwordHash = bcrypt.hashSync(password, 10);
  const result = db.prepare(`
    INSERT INTO users (full_name, email, contact_number, address, password_hash, role)
    VALUES (?, ?, ?, ?, ?, 'customer')
  `).run(fullName, email, contactNumber, address, passwordHash);

  const userId = result.lastInsertRowid;
  const prevSid = req.sessionID;
  req.session.regenerate((err) => {
    if (err) return res.status(500).json({ error: 'Session error during registration.' });
    req.session.userId = userId;
    req.session.csrfToken = res.locals.csrfToken;
    mergeGuestCartToUser(db, prevSid, userId);

    const user = db.prepare('SELECT id, full_name, email, contact_number, address, role, created_at FROM users WHERE id = ?').get(userId);
    res.status(201).json({ message: 'Account created successfully.', user });
  });
};

exports.login = (req, res) => {
  const email = cleanText(req.body.email, 150).toLowerCase();
  const password = String(req.body.password || '');

  if (!isValidEmail(email) || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const db = getDb();
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  if (!user.is_active) {
    return res.status(403).json({ error: 'This account has been deactivated. Contact support.' });
  }

  const prevSid = req.sessionID;
  req.session.regenerate((err) => {
    if (err) return res.status(500).json({ error: 'Session error during login.' });
    req.session.userId = user.id;
    req.session.csrfToken = res.locals.csrfToken;
    mergeGuestCartToUser(db, prevSid, user.id);

    const safeUser = {
      id: user.id,
      full_name: user.full_name,
      email: user.email,
      contact_number: user.contact_number,
      address: user.address,
      role: user.role
    };
    res.json({ message: 'Signed in successfully.', user: safeUser });
  });
};

exports.logout = (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('av.sid');
    res.json({ message: 'Logged out successfully.' });
  });
};

exports.me = (req, res) => {
  res.json({ user: req.user || null, csrfToken: res.locals.csrfToken });
};

exports.updateProfile = (req, res) => {
  const fullName = cleanText(req.body.full_name, 100);
  const contactNumber = cleanText(req.body.contact_number, 30);
  const address = cleanText(req.body.address, 300);

  if (!fullName || fullName.length < 2) {
    return res.status(400).json({ error: 'Full name must be at least 2 characters.' });
  }

  const db = getDb();
  db.prepare(`
    UPDATE users SET full_name = ?, contact_number = ?, address = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(fullName, contactNumber, address, req.user.id);

  const updated = db.prepare('SELECT id, full_name, email, contact_number, address, role, created_at FROM users WHERE id = ?').get(req.user.id);
  res.json({ message: 'Profile updated successfully.', user: updated });
};

exports.changePassword = (req, res) => {
  const currentPassword = String(req.body.current_password || '');
  const newPassword = String(req.body.new_password || '');

  if (!currentPassword || !isStrongPassword(newPassword)) {
    return res.status(400).json({ error: 'Current password and a new password (min 6 chars) are required.' });
  }

  const db = getDb();
  const user = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user.id);
  if (!user || !bcrypt.compareSync(currentPassword, user.password_hash)) {
    return res.status(401).json({ error: 'Current password is incorrect.' });
  }

  const newHash = bcrypt.hashSync(newPassword, 10);
  db.prepare('UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(newHash, req.user.id);
  res.json({ message: 'Password updated successfully.' });
};
