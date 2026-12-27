const crypto = require('crypto');
const { getDb } = require('../database/db');
const { cleanText, isValidEmail } = require('../utils/validators');
const { getOrCreateCart, buildCartResponse } = require('./cartController');

exports.checkout = (req, res) => {
  const customerName = cleanText(req.body.customer_name, 100);
  const customerEmail = cleanText(req.body.customer_email, 150).toLowerCase();
  const customerPhone = cleanText(req.body.customer_phone, 30);
  const shippingAddress = cleanText(req.body.shipping_address, 300);
  const city = cleanText(req.body.city, 80);
  const postalCode = cleanText(req.body.postal_code, 20);
  const country = cleanText(req.body.country || 'United States', 80);
  const couponCode = cleanText(req.body.coupon_code || '', 40).toUpperCase();
  const paymentMethod = cleanText(req.body.payment_method || 'demo_card', 40);
  const notes = cleanText(req.body.notes || '', 400);

  if (!customerName || !isValidEmail(customerEmail) || !shippingAddress || !city || !postalCode) {
    return res.status(400).json({ error: 'Please complete all required shipping fields.' });
  }
  if (!['demo_card', 'demo_upi', 'demo_cod'].includes(paymentMethod)) {
    return res.status(400).json({ error: 'Invalid demo payment method.' });
  }

  const db = getDb();
  const cart = getOrCreateCart(db, req);
  const cartData = buildCartResponse(db, cart.id);

  if (!cartData.items.length) {
    return res.status(400).json({ error: 'Your shopping cart is empty.' });
  }

  const tx = db.transaction(() => {
    // Verify stock for every item
    for (const item of cartData.items) {
      const prod = db.prepare('SELECT stock_quantity, name FROM products WHERE id = ?').get(item.product_id);
      if (!prod || prod.stock_quantity < item.quantity) {
        throw new Error(`Insufficient stock for ${item.name}.`);
      }
    }

    let discountAmount = 0;
    let appliedCoupon = null;
    if (couponCode) {
      const coupon = db.prepare('SELECT * FROM coupons WHERE code = ? AND is_active = 1').get(couponCode);
      if (coupon && cartData.subtotal >= coupon.min_order_amount &&
          (!coupon.expires_at || new Date(coupon.expires_at) >= new Date()) &&
          (coupon.max_uses === null || coupon.used_count < coupon.max_uses)) {
        discountAmount = coupon.discount_type === 'percentage'
          ? (cartData.subtotal * coupon.discount_value) / 100
          : coupon.discount_value;
        discountAmount = Number(Math.min(cartData.subtotal, discountAmount).toFixed(2));
        appliedCoupon = coupon;
      }
    }

    const afterDiscount = Math.max(0, cartData.subtotal - discountAmount);
    const shippingCost = afterDiscount >= 100 ? 0 : 9.99;
    const taxAmount = Number((afterDiscount * 0.08).toFixed(2));
    const totalAmount = Number((afterDiscount + shippingCost + taxAmount).toFixed(2));

    const orderNumber = `AV-${new Date().getFullYear()}-${crypto.randomInt(10000, 99999)}`;
    const trackingNumber = `TRK-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const paymentStatus = paymentMethod === 'demo_cod' ? 'pending' : 'demo_paid';

    const orderRes = db.prepare(`
      INSERT INTO orders (
        order_number, user_id, customer_name, customer_email, customer_phone,
        shipping_address, city, postal_code, country,
        subtotal, discount_amount, shipping_cost, tax_amount, total_amount,
        coupon_code, payment_method, payment_status, order_status, tracking_number, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'processing', ?, ?)
    `).run(
      orderNumber, req.user ? req.user.id : null, customerName, customerEmail, customerPhone,
      shippingAddress, city, postalCode, country,
      cartData.subtotal, discountAmount, shippingCost, taxAmount, totalAmount,
      appliedCoupon ? appliedCoupon.code : null, paymentMethod, paymentStatus, trackingNumber, notes
    );

    const orderId = orderRes.lastInsertRowid;
    const insertOrderItem = db.prepare(`
      INSERT INTO order_items (order_id, product_id, product_name, product_slug, sku, unit_price, quantity, line_total)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const decStock = db.prepare('UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ?');

    for (const item of cartData.items) {
      insertOrderItem.run(orderId, item.product_id, item.name, item.slug, item.sku, item.unit_price, item.quantity, item.line_total);
      decStock.run(item.quantity, item.product_id);
    }

    if (appliedCoupon) {
      db.prepare('UPDATE coupons SET used_count = used_count + 1 WHERE id = ?').run(appliedCoupon.id);
    }

    db.prepare('DELETE FROM cart_items WHERE cart_id = ?').run(cart.id);

    return {
      order_id: orderId,
      order_number: orderNumber,
      tracking_number: trackingNumber,
      payment_mode: 'DEMO_SANDBOX',
      payment_status: paymentStatus,
      total_amount: totalAmount
    };
  });

  try {
    const result = tx();
    res.status(201).json({
      message: 'Demo order placed successfully! (Demo Payment Mode — no real charge was made.)',
      order: result
    });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Unable to complete checkout.' });
  }
};

exports.listMyOrders = (req, res) => {
  const db = getDb();
  const orders = db.prepare(`
    SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC
  `).all(req.user.id);

  const getItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?');
  const enriched = orders.map((o) => ({ ...o, items: getItems.all(o.id) }));
  res.json({ orders: enriched });
};

exports.trackOrder = (req, res) => {
  const orderNumber = cleanText(req.params.orderNumber, 40).toUpperCase();
  const db = getDb();
  const order = db.prepare(`
    SELECT id, order_number, order_status, payment_status, payment_method, tracking_number,
           subtotal, discount_amount, shipping_cost, tax_amount, total_amount,
           city, country, created_at, updated_at, user_id
    FROM orders WHERE order_number = ?
  `).get(orderNumber);

  if (!order) {
    return res.status(404).json({ error: 'Order not found. Please check your order number.' });
  }

  const items = db.prepare('SELECT product_name, product_slug, quantity, unit_price, line_total FROM order_items WHERE order_id = ?').all(order.id);
  res.json({ order: { ...order, items } });
};
