const { getDb } = require('../database/db');
const { cleanText } = require('../utils/validators');

function getOrCreateCart(db, req) {
  if (req.user) {
    let cart = db.prepare('SELECT * FROM carts WHERE user_id = ?').get(req.user.id);
    if (!cart) {
      const res = db.prepare('INSERT INTO carts (user_id) VALUES (?)').run(req.user.id);
      cart = { id: res.lastInsertRowid, user_id: req.user.id };
    }
    return cart;
  }
  const sid = req.sessionID;
  req.session.cartInitialized = true;
  let cart = db.prepare('SELECT * FROM carts WHERE session_id = ? AND user_id IS NULL').get(sid);
  if (!cart) {
    const res = db.prepare('INSERT INTO carts (session_id) VALUES (?)').run(sid);
    cart = { id: res.lastInsertRowid, session_id: sid };
  }
  return cart;
}

function buildCartResponse(db, cartId) {
  const items = db.prepare(`
    SELECT
      ci.id, ci.product_id, ci.quantity,
      p.name, p.slug, p.sku, p.price, p.discount_price, p.stock_quantity,
      c.name as category_name,
      (SELECT image_url FROM product_images WHERE product_id = p.id ORDER BY is_primary DESC, sort_order ASC LIMIT 1) as image_url
    FROM cart_items ci
    JOIN products p ON p.id = ci.product_id
    JOIN categories c ON c.id = p.category_id
    WHERE ci.cart_id = ?
    ORDER BY ci.created_at DESC
  `).all(cartId);

  let subtotal = 0;
  let itemCount = 0;
  const enriched = items.map((item) => {
    const unitPrice = item.discount_price !== null ? item.discount_price : item.price;
    const lineTotal = Number((unitPrice * item.quantity).toFixed(2));
    subtotal += lineTotal;
    itemCount += item.quantity;
    return {
      ...item,
      unit_price: unitPrice,
      line_total: lineTotal,
      image_url: item.image_url || '/assets/images/og-default.svg'
    };
  });

  return {
    items: enriched,
    subtotal: Number(subtotal.toFixed(2)),
    itemCount
  };
}

exports.getCart = (req, res) => {
  const db = getDb();
  const cart = getOrCreateCart(db, req);
  res.json(buildCartResponse(db, cart.id));
};

exports.addToCart = (req, res) => {
  const productId = parseInt(req.body.product_id, 10);
  const quantity = Math.max(1, parseInt(req.body.quantity, 10) || 1);
  if (!productId) return res.status(400).json({ error: 'Valid product_id is required.' });

  const db = getDb();
  const product = db.prepare('SELECT id, name, stock_quantity FROM products WHERE id = ?').get(productId);
  if (!product) return res.status(404).json({ error: 'Product not found.' });
  if (product.stock_quantity < 1) return res.status(400).json({ error: 'This product is currently out of stock.' });

  const cart = getOrCreateCart(db, req);
  const existing = db.prepare('SELECT id, quantity FROM cart_items WHERE cart_id = ? AND product_id = ?').get(cart.id, productId);
  const newQty = Math.min(product.stock_quantity, (existing ? existing.quantity : 0) + quantity);

  if (existing) {
    db.prepare('UPDATE cart_items SET quantity = ? WHERE id = ?').run(newQty, existing.id);
  } else {
    db.prepare('INSERT INTO cart_items (cart_id, product_id, quantity) VALUES (?, ?, ?)').run(cart.id, productId, newQty);
  }
  db.prepare('UPDATE carts SET updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(cart.id);

  res.json({ message: `Added ${product.name} to cart.`, ...buildCartResponse(db, cart.id) });
};

exports.updateCartItem = (req, res) => {
  const productId = parseInt(req.params.productId, 10);
  const quantity = parseInt(req.body.quantity, 10);
  if (!productId || Number.isNaN(quantity)) return res.status(400).json({ error: 'Invalid product or quantity.' });

  const db = getDb();
  const cart = getOrCreateCart(db, req);
  if (quantity <= 0) {
    db.prepare('DELETE FROM cart_items WHERE cart_id = ? AND product_id = ?').run(cart.id, productId);
  } else {
    const product = db.prepare('SELECT stock_quantity FROM products WHERE id = ?').get(productId);
    const capped = product ? Math.min(product.stock_quantity, quantity) : quantity;
    db.prepare('UPDATE cart_items SET quantity = ? WHERE cart_id = ? AND product_id = ?').run(capped, cart.id, productId);
  }
  res.json(buildCartResponse(db, cart.id));
};

exports.removeCartItem = (req, res) => {
  const productId = parseInt(req.params.productId, 10);
  const db = getDb();
  const cart = getOrCreateCart(db, req);
  db.prepare('DELETE FROM cart_items WHERE cart_id = ? AND product_id = ?').run(cart.id, productId);
  res.json(buildCartResponse(db, cart.id));
};

exports.validateCoupon = (req, res) => {
  const code = cleanText(req.body.code || '', 40).toUpperCase();
  const subtotal = Number(req.body.subtotal) || 0;
  if (!code) return res.status(400).json({ error: 'Please enter a coupon code.' });

  const db = getDb();
  const coupon = db.prepare('SELECT * FROM coupons WHERE code = ? AND is_active = 1').get(code);
  if (!coupon) return res.status(404).json({ error: 'Invalid or inactive coupon code.' });
  if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) {
    return res.status(400).json({ error: 'This coupon has expired.' });
  }
  if (coupon.max_uses !== null && coupon.used_count >= coupon.max_uses) {
    return res.status(400).json({ error: 'This coupon has reached its usage limit.' });
  }
  if (subtotal < coupon.min_order_amount) {
    return res.status(400).json({ error: `Minimum order of $${coupon.min_order_amount.toFixed(2)} required for this coupon.` });
  }

  let discount = coupon.discount_type === 'percentage'
    ? (subtotal * coupon.discount_value) / 100
    : coupon.discount_value;
  discount = Number(Math.min(subtotal, discount).toFixed(2));

  res.json({
    valid: true,
    code: coupon.code,
    discount_type: coupon.discount_type,
    discount_value: coupon.discount_value,
    discount_amount: discount,
    message: `Coupon ${coupon.code} applied (-$${discount.toFixed(2)}).`
  });
};

// Wishlist (authenticated)
function getOrCreateWishlist(db, userId) {
  let wl = db.prepare('SELECT * FROM wishlists WHERE user_id = ?').get(userId);
  if (!wl) {
    const res = db.prepare('INSERT INTO wishlists (user_id) VALUES (?)').run(userId);
    wl = { id: res.lastInsertRowid, user_id: userId };
  }
  return wl;
}

exports.getWishlist = (req, res) => {
  const db = getDb();
  const wl = getOrCreateWishlist(db, req.user.id);
  const items = db.prepare(`
    SELECT p.id, p.name, p.slug, p.price, p.discount_price, p.stock_quantity, p.rating,
           c.name as category_name,
           (SELECT image_url FROM product_images WHERE product_id = p.id ORDER BY is_primary DESC, sort_order ASC LIMIT 1) as image_url
    FROM wishlist_items wi
    JOIN products p ON p.id = wi.product_id
    JOIN categories c ON c.id = p.category_id
    WHERE wi.wishlist_id = ?
    ORDER BY wi.created_at DESC
  `).all(wl.id);
  res.json({ items });
};

exports.addToWishlist = (req, res) => {
  const productId = parseInt(req.params.productId, 10);
  const db = getDb();
  const product = db.prepare('SELECT id, name FROM products WHERE id = ?').get(productId);
  if (!product) return res.status(404).json({ error: 'Product not found.' });

  const wl = getOrCreateWishlist(db, req.user.id);
  db.prepare('INSERT OR IGNORE INTO wishlist_items (wishlist_id, product_id) VALUES (?, ?)').run(wl.id, productId);
  res.json({ message: `Saved ${product.name} to wishlist.` });
};

exports.removeFromWishlist = (req, res) => {
  const productId = parseInt(req.params.productId, 10);
  const db = getDb();
  const wl = getOrCreateWishlist(db, req.user.id);
  db.prepare('DELETE FROM wishlist_items WHERE wishlist_id = ? AND product_id = ?').run(wl.id, productId);
  res.json({ message: 'Removed from wishlist.' });
};

exports.getOrCreateCart = getOrCreateCart;
exports.buildCartResponse = buildCartResponse;
