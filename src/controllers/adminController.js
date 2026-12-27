const { getDb } = require('../database/db');
const { cleanText, slugify } = require('../utils/validators');
const { ensureProductAsset, ensureBlogAsset } = require('../utils/generateAssets');

exports.getAnalytics = (_req, res) => {
  const db = getDb();
  const totalCustomers = db.prepare("SELECT COUNT(*) as cnt FROM users WHERE role = 'customer'").get().cnt;
  const totalProducts = db.prepare('SELECT COUNT(*) as cnt FROM products').get().cnt;
  const totalOrders = db.prepare('SELECT COUNT(*) as cnt FROM orders').get().cnt;
  const revenueRow = db.prepare("SELECT COALESCE(SUM(total_amount), 0) as total FROM orders WHERE order_status != 'cancelled'").get();

  const ordersByStatus = db.prepare(`
    SELECT order_status, COUNT(*) as count, COALESCE(SUM(total_amount), 0) as revenue
    FROM orders
    GROUP BY order_status
  `).all();

  const revenueSeries = db.prepare(`
    SELECT date(created_at) as day, COUNT(*) as orders, COALESCE(SUM(total_amount), 0) as revenue
    FROM orders
    WHERE order_status != 'cancelled' AND created_at >= datetime('now', '-30 days')
    GROUP BY date(created_at)
    ORDER BY day ASC
  `).all();

  const recentTransactions = db.prepare(`
    SELECT id, order_number, customer_name, customer_email, total_amount, payment_status, order_status, created_at
    FROM orders
    ORDER BY created_at DESC
    LIMIT 10
  `).all();

  const lowStock = db.prepare(`
    SELECT id, name, sku, stock_quantity FROM products WHERE stock_quantity <= 20 ORDER BY stock_quantity ASC LIMIT 8
  `).all();

  res.json({
    summary: {
      totalCustomers,
      totalProducts,
      totalOrders,
      totalRevenue: Number((revenueRow.total || 0).toFixed(2))
    },
    ordersByStatus,
    revenueSeries,
    recentTransactions,
    lowStock
  });
};

// Products CRUD
exports.listProducts = (req, res) => {
  const db = getDb();
  const q = cleanText(req.query.q || '', 100);
  const where = q ? 'WHERE p.name LIKE ? OR p.sku LIKE ?' : '';
  const params = q ? [`%${q}%`, `%${q}%`] : [];
  const products = db.prepare(`
    SELECT p.*, c.name as category_name,
      (SELECT image_url FROM product_images WHERE product_id = p.id ORDER BY is_primary DESC, sort_order ASC LIMIT 1) as primary_image
    FROM products p
    JOIN categories c ON c.id = p.category_id
    ${where}
    ORDER BY p.id DESC
  `).all(...params);
  res.json({ products });
};

exports.createProduct = (req, res) => {
  const name = cleanText(req.body.name, 160);
  const slug = slugify(req.body.slug || name);
  const description = cleanText(req.body.description, 4000);
  const price = Number(req.body.price);
  const discountPrice = req.body.discount_price !== '' && req.body.discount_price !== null && req.body.discount_price !== undefined
    ? Number(req.body.discount_price) : null;
  const categoryId = parseInt(req.body.category_id, 10);
  const stockQuantity = Math.max(0, parseInt(req.body.stock_quantity, 10) || 0);
  const sku = cleanText(req.body.sku, 50).toUpperCase();
  const specs = typeof req.body.specifications === 'string' ? req.body.specifications : JSON.stringify(req.body.specifications || {});
  const isFeatured = req.body.is_featured ? 1 : 0;
  const isTrending = req.body.is_trending ? 1 : 0;
  const isBestseller = req.body.is_bestseller ? 1 : 0;
  const isNewArrival = req.body.is_new_arrival ? 1 : 0;
  const seoTitle = cleanText(req.body.seo_title || `${name} | AV — Aesthetic Ventures`, 160);
  const seoDescription = cleanText(req.body.seo_description || description.slice(0, 155), 300);

  if (!name || !slug || !description || Number.isNaN(price) || price < 0 || !categoryId || !sku) {
    return res.status(400).json({ error: 'Name, description, valid price, category, and SKU are required.' });
  }

  const db = getDb();
  const cat = db.prepare('SELECT name FROM categories WHERE id = ?').get(categoryId);
  if (!cat) return res.status(400).json({ error: 'Invalid category.' });

  try {
    const resProd = db.prepare(`
      INSERT INTO products (
        name, slug, description, price, discount_price, category_id, stock_quantity, sku,
        specifications, is_featured, is_trending, is_bestseller, is_new_arrival, seo_title, seo_description
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      name, slug, description, price, discountPrice, categoryId, stockQuantity, sku,
      specs, isFeatured, isTrending, isBestseller, isNewArrival, seoTitle, seoDescription
    );

    const productId = resProd.lastInsertRowid;
    const imageUrl = cleanText(req.body.image_url || '', 300);
    if (imageUrl) {
      db.prepare('INSERT INTO product_images (product_id, image_url, alt_text, is_primary, sort_order) VALUES (?, ?, ?, 1, 0)')
        .run(productId, imageUrl, name);
    } else {
      const imgs = ensureProductAsset(slug, name, cat.name);
      db.prepare('INSERT INTO product_images (product_id, image_url, alt_text, is_primary, sort_order) VALUES (?, ?, ?, 1, 0)')
        .run(productId, imgs[0], `${name} — Front View`);
    }

    res.status(201).json({ message: 'Product created.', id: productId });
  } catch (err) {
    res.status(400).json({ error: err.message.includes('UNIQUE') ? 'Product slug or SKU already exists.' : err.message });
  }
};

exports.updateProduct = (req, res) => {
  const id = parseInt(req.params.id, 10);
  const db = getDb();
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Product not found.' });

  const name = cleanText(req.body.name || existing.name, 160);
  const slug = slugify(req.body.slug || existing.slug);
  const description = cleanText(req.body.description || existing.description, 4000);
  const price = req.body.price !== undefined ? Number(req.body.price) : existing.price;
  const discountPrice = req.body.discount_price !== '' && req.body.discount_price !== null && req.body.discount_price !== undefined
    ? Number(req.body.discount_price) : null;
  const categoryId = parseInt(req.body.category_id || existing.category_id, 10);
  const stockQuantity = req.body.stock_quantity !== undefined ? Math.max(0, parseInt(req.body.stock_quantity, 10)) : existing.stock_quantity;
  const sku = cleanText(req.body.sku || existing.sku, 50).toUpperCase();
  const isFeatured = req.body.is_featured !== undefined ? (req.body.is_featured ? 1 : 0) : existing.is_featured;
  const isTrending = req.body.is_trending !== undefined ? (req.body.is_trending ? 1 : 0) : existing.is_trending;
  const isBestseller = req.body.is_bestseller !== undefined ? (req.body.is_bestseller ? 1 : 0) : existing.is_bestseller;
  const isNewArrival = req.body.is_new_arrival !== undefined ? (req.body.is_new_arrival ? 1 : 0) : existing.is_new_arrival;
  const seoTitle = cleanText(req.body.seo_title || existing.seo_title, 160);
  const seoDescription = cleanText(req.body.seo_description || existing.seo_description, 300);

  db.prepare(`
    UPDATE products SET
      name = ?, slug = ?, description = ?, price = ?, discount_price = ?, category_id = ?,
      stock_quantity = ?, sku = ?, is_featured = ?, is_trending = ?, is_bestseller = ?,
      is_new_arrival = ?, seo_title = ?, seo_description = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(
    name, slug, description, price, discountPrice, categoryId, stockQuantity, sku,
    isFeatured, isTrending, isBestseller, isNewArrival, seoTitle, seoDescription, id
  );

  if (req.body.image_url) {
    const imgUrl = cleanText(req.body.image_url, 300);
    db.prepare('UPDATE product_images SET is_primary = 0 WHERE product_id = ?').run(id);
    db.prepare('INSERT INTO product_images (product_id, image_url, alt_text, is_primary, sort_order) VALUES (?, ?, ?, 1, 0)')
      .run(id, imgUrl, name);
  }

  res.json({ message: 'Product updated.' });
};

exports.deleteProduct = (req, res) => {
  const db = getDb();
  const resDel = db.prepare('DELETE FROM products WHERE id = ?').run(parseInt(req.params.id, 10));
  if (!resDel.changes) return res.status(404).json({ error: 'Product not found.' });
  res.json({ message: 'Product deleted.' });
};

exports.uploadAsset = (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No valid image uploaded.' });
  res.json({ url: `/uploads/${req.file.filename}`, filename: req.file.filename });
};

// Categories CRUD
exports.listCategories = (_req, res) => {
  const db = getDb();
  const categories = db.prepare(`
    SELECT c.*, COUNT(p.id) as product_count
    FROM categories c LEFT JOIN products p ON p.category_id = c.id
    GROUP BY c.id ORDER BY c.id ASC
  `).all();
  res.json({ categories });
};

exports.createCategory = (req, res) => {
  const name = cleanText(req.body.name, 100);
  const slug = slugify(req.body.slug || name);
  const description = cleanText(req.body.description || '', 500);
  if (!name || !slug) return res.status(400).json({ error: 'Category name is required.' });
  const db = getDb();
  const imgs = ensureProductAsset(`cat-${slug}`, name, name);
  try {
    const r = db.prepare(`
      INSERT INTO categories (name, slug, description, image_url, seo_title, seo_description)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(name, slug, description, imgs[0], `${name} | AV — Aesthetic Ventures`, description);
    res.status(201).json({ message: 'Category created.', id: r.lastInsertRowid });
  } catch (err) {
    res.status(400).json({ error: 'Category name or slug already exists.' });
  }
};

exports.deleteCategory = (req, res) => {
  const db = getDb();
  try {
    const r = db.prepare('DELETE FROM categories WHERE id = ?').run(parseInt(req.params.id, 10));
    if (!r.changes) return res.status(404).json({ error: 'Category not found.' });
    res.json({ message: 'Category deleted.' });
  } catch (_) {
    res.status(400).json({ error: 'Cannot delete a category that still has products.' });
  }
};

// Orders Management
exports.listOrders = (req, res) => {
  const db = getDb();
  const status = cleanText(req.query.status || '', 30);
  const where = status ? 'WHERE order_status = ?' : '';
  const params = status ? [status] : [];
  const orders = db.prepare(`SELECT * FROM orders ${where} ORDER BY created_at DESC`).all(...params);
  res.json({ orders });
};

exports.updateOrderStatus = (req, res) => {
  const id = parseInt(req.params.id, 10);
  const orderStatus = cleanText(req.body.order_status, 30);
  const trackingNumber = req.body.tracking_number !== undefined ? cleanText(req.body.tracking_number, 60) : undefined;
  if (!['pending', 'processing', 'shipped', 'delivered', 'cancelled'].includes(orderStatus)) {
    return res.status(400).json({ error: 'Invalid order status.' });
  }
  const db = getDb();
  if (trackingNumber !== undefined) {
    db.prepare('UPDATE orders SET order_status = ?, tracking_number = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(orderStatus, trackingNumber, id);
  } else {
    db.prepare('UPDATE orders SET order_status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(orderStatus, id);
  }
  res.json({ message: 'Order updated.' });
};

// Customers
exports.listCustomers = (_req, res) => {
  const db = getDb();
  const customers = db.prepare(`
    SELECT u.id, u.full_name, u.email, u.contact_number, u.address, u.role, u.is_active, u.created_at,
           COUNT(o.id) as order_count, COALESCE(SUM(o.total_amount), 0) as total_spent
    FROM users u
    LEFT JOIN orders o ON o.user_id = u.id
    WHERE u.role = 'customer'
    GROUP BY u.id
    ORDER BY u.created_at DESC
  `).all();
  res.json({ customers });
};

exports.toggleCustomerStatus = (req, res) => {
  const id = parseInt(req.params.id, 10);
  const db = getDb();
  db.prepare('UPDATE users SET is_active = CASE WHEN is_active = 1 THEN 0 ELSE 1 END WHERE id = ? AND role = ?')
    .run(id, 'customer');
  res.json({ message: 'Customer status updated.' });
};

// Reviews
exports.listReviews = (_req, res) => {
  const db = getDb();
  const reviews = db.prepare(`
    SELECT r.*, p.name as product_name, p.slug as product_slug
    FROM reviews r
    JOIN products p ON p.id = r.product_id
    ORDER BY r.created_at DESC
  `).all();
  res.json({ reviews });
};

exports.toggleReviewApproval = (req, res) => {
  const id = parseInt(req.params.id, 10);
  const db = getDb();
  db.prepare('UPDATE reviews SET is_approved = CASE WHEN is_approved = 1 THEN 0 ELSE 1 END WHERE id = ?').run(id);
  res.json({ message: 'Review visibility updated.' });
};

exports.deleteReview = (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM reviews WHERE id = ?').run(parseInt(req.params.id, 10));
  res.json({ message: 'Review deleted.' });
};

// Coupons
exports.listCoupons = (_req, res) => {
  const db = getDb();
  const coupons = db.prepare('SELECT * FROM coupons ORDER BY created_at DESC').all();
  res.json({ coupons });
};

exports.createCoupon = (req, res) => {
  const code = cleanText(req.body.code, 40).toUpperCase();
  const discountType = req.body.discount_type === 'fixed' ? 'fixed' : 'percentage';
  const discountValue = Number(req.body.discount_value);
  const minOrderAmount = Number(req.body.min_order_amount) || 0;
  const maxUses = req.body.max_uses ? parseInt(req.body.max_uses, 10) : null;

  if (!code || Number.isNaN(discountValue) || discountValue <= 0) {
    return res.status(400).json({ error: 'Valid coupon code and positive discount value are required.' });
  }
  const db = getDb();
  try {
    db.prepare(`
      INSERT INTO coupons (code, discount_type, discount_value, min_order_amount, max_uses, is_active)
      VALUES (?, ?, ?, ?, ?, 1)
    `).run(code, discountType, discountValue, minOrderAmount, maxUses);
    res.status(201).json({ message: `Coupon ${code} created.` });
  } catch (_) {
    res.status(400).json({ error: 'Coupon code already exists.' });
  }
};

exports.toggleCoupon = (req, res) => {
  const db = getDb();
  db.prepare('UPDATE coupons SET is_active = CASE WHEN is_active = 1 THEN 0 ELSE 1 END WHERE id = ?')
    .run(parseInt(req.params.id, 10));
  res.json({ message: 'Coupon status updated.' });
};

exports.deleteCoupon = (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM coupons WHERE id = ?').run(parseInt(req.params.id, 10));
  res.json({ message: 'Coupon deleted.' });
};

// Blogs CRUD
exports.listBlogs = (_req, res) => {
  const db = getDb();
  const blogs = db.prepare('SELECT * FROM blogs ORDER BY published_at DESC, id DESC').all();
  res.json({ blogs });
};

exports.createBlog = (req, res) => {
  const title = cleanText(req.body.title, 200);
  const slug = slugify(req.body.slug || title);
  const excerpt = cleanText(req.body.excerpt, 500);
  const content = String(req.body.content || '').trim();
  const author = cleanText(req.body.author || 'AV Editorial Team', 100);
  const category = cleanText(req.body.category || 'Tech Guides', 80);
  const tags = cleanText(req.body.tags || '', 250);
  const seoTitle = cleanText(req.body.seo_title || `${title} | AV Journal`, 160);
  const seoDescription = cleanText(req.body.seo_description || excerpt.slice(0, 155), 300);

  if (!title || !slug || !excerpt || !content) {
    return res.status(400).json({ error: 'Title, excerpt, and content are required.' });
  }

  const featuredImage = cleanText(req.body.featured_image || '', 300) || ensureBlogAsset(slug, title, category);
  const db = getDb();
  try {
    const r = db.prepare(`
      INSERT INTO blogs (title, slug, excerpt, content, featured_image, featured_image_alt, author, category, tags, seo_title, seo_description, is_published)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `).run(title, slug, excerpt, content, featuredImage, title, author, category, tags, seoTitle, seoDescription);
    res.status(201).json({ message: 'Blog article published.', id: r.lastInsertRowid });
  } catch (_) {
    res.status(400).json({ error: 'A blog article with this slug already exists.' });
  }
};

exports.updateBlog = (req, res) => {
  const id = parseInt(req.params.id, 10);
  const db = getDb();
  const existing = db.prepare('SELECT * FROM blogs WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Article not found.' });

  const title = cleanText(req.body.title || existing.title, 200);
  const excerpt = cleanText(req.body.excerpt || existing.excerpt, 500);
  const content = req.body.content !== undefined ? String(req.body.content).trim() : existing.content;
  const category = cleanText(req.body.category || existing.category, 80);
  const seoTitle = cleanText(req.body.seo_title || existing.seo_title, 160);
  const seoDescription = cleanText(req.body.seo_description || existing.seo_description, 300);
  const isPublished = req.body.is_published !== undefined ? (req.body.is_published ? 1 : 0) : existing.is_published;

  db.prepare(`
    UPDATE blogs SET title = ?, excerpt = ?, content = ?, category = ?, seo_title = ?, seo_description = ?, is_published = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(title, excerpt, content, category, seoTitle, seoDescription, isPublished, id);
  res.json({ message: 'Blog article updated.' });
};

exports.deleteBlog = (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM blogs WHERE id = ?').run(parseInt(req.params.id, 10));
  res.json({ message: 'Blog article deleted.' });
};

// SEO Metadata
exports.listSeo = (_req, res) => {
  const db = getDb();
  const seo = db.prepare('SELECT * FROM seo_metadata ORDER BY id ASC').all();
  res.json({ seo });
};

exports.updateSeo = (req, res) => {
  const pageKey = cleanText(req.params.pageKey, 60);
  const title = cleanText(req.body.title, 160);
  const description = cleanText(req.body.description, 320);
  const keywords = cleanText(req.body.keywords || '', 400);
  if (!title || !description) return res.status(400).json({ error: 'SEO title and description are required.' });

  const db = getDb();
  db.prepare(`
    UPDATE seo_metadata SET title = ?, description = ?, keywords = ?, updated_at = CURRENT_TIMESTAMP
    WHERE page_key = ?
  `).run(title, description, keywords, pageKey);
  res.json({ message: 'SEO metadata updated.' });
};

// Privacy requests
exports.listPrivacyRequests = (_req, res) => {
  const db = getDb();
  const requests = db.prepare('SELECT * FROM user_privacy_requests ORDER BY created_at DESC').all();
  res.json({ requests });
};

exports.updatePrivacyRequestStatus = (req, res) => {
  const id = parseInt(req.params.id, 10);
  const status = cleanText(req.body.status, 30);
  if (!['pending', 'in_review', 'completed', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status.' });
  }
  const db = getDb();
  db.prepare('UPDATE user_privacy_requests SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(status, id);
  res.json({ message: 'Privacy request status updated.' });
};
