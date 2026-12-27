const { getDb } = require('../database/db');
const { cleanText } = require('../utils/validators');

function hydrateProducts(db, rows) {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const placeholders = ids.map(() => '?').join(',');
  const images = db.prepare(`
    SELECT product_id, image_url, alt_text, is_primary
    FROM product_images
    WHERE product_id IN (${placeholders})
    ORDER BY is_primary DESC, sort_order ASC
  `).all(...ids);

  const imgMap = {};
  for (const img of images) {
    if (!imgMap[img.product_id]) imgMap[img.product_id] = [];
    imgMap[img.product_id].push(img);
  }

  return rows.map((r) => {
    let specs = {};
    try { specs = JSON.parse(r.specifications || '{}'); } catch (_) {}
    const prodImgs = imgMap[r.id] || [];
    return {
      ...r,
      specifications: specs,
      primary_image: prodImgs[0]?.image_url || '/assets/images/og-default.svg',
      images: prodImgs
    };
  });
}

exports.listCategories = (_req, res) => {
  const db = getDb();
  const categories = db.prepare(`
    SELECT c.*, COUNT(p.id) as product_count
    FROM categories c
    LEFT JOIN products p ON p.category_id = c.id
    GROUP BY c.id
    ORDER BY c.id ASC
  `).all();
  res.json({ categories });
};

exports.listProducts = (req, res) => {
  const db = getDb();
  const q = cleanText(req.query.q || '', 100);
  const category = cleanText(req.query.category || '', 100);
  const minPrice = req.query.minPrice !== undefined && req.query.minPrice !== '' ? Number(req.query.minPrice) : null;
  const maxPrice = req.query.maxPrice !== undefined && req.query.maxPrice !== '' ? Number(req.query.maxPrice) : null;
  const sort = cleanText(req.query.sort || 'featured', 30);
  const featured = req.query.featured === '1' || req.query.featured === 'true';
  const trending = req.query.trending === '1' || req.query.trending === 'true';
  const bestseller = req.query.bestseller === '1' || req.query.bestseller === 'true';
  const newArrival = req.query.new_arrival === '1' || req.query.new_arrival === 'true';
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(48, Math.max(1, parseInt(req.query.limit, 10) || 12));
  const offset = (page - 1) * limit;

  const where = ['1=1'];
  const params = [];

  if (q) {
    where.push('(p.name LIKE ? OR p.description LIKE ? OR p.sku LIKE ? OR c.name LIKE ?)');
    const like = `%${q}%`;
    params.push(like, like, like, like);
  }
  if (category) {
    where.push('c.slug = ?');
    params.push(category);
  }
  if (minPrice !== null && !Number.isNaN(minPrice)) {
    where.push('COALESCE(p.discount_price, p.price) >= ?');
    params.push(minPrice);
  }
  if (maxPrice !== null && !Number.isNaN(maxPrice)) {
    where.push('COALESCE(p.discount_price, p.price) <= ?');
    params.push(maxPrice);
  }
  if (featured) where.push('p.is_featured = 1');
  if (trending) where.push('p.is_trending = 1');
  if (bestseller) where.push('p.is_bestseller = 1');
  if (newArrival) where.push('p.is_new_arrival = 1');

  let orderBy = 'p.is_featured DESC, p.id DESC';
  if (sort === 'price_asc') orderBy = 'COALESCE(p.discount_price, p.price) ASC';
  else if (sort === 'price_desc') orderBy = 'COALESCE(p.discount_price, p.price) DESC';
  else if (sort === 'rating') orderBy = 'p.rating DESC, p.review_count DESC';
  else if (sort === 'newest') orderBy = 'p.created_at DESC, p.id DESC';

  const whereSql = where.join(' AND ');
  const totalRow = db.prepare(`
    SELECT COUNT(*) as total
    FROM products p
    JOIN categories c ON c.id = p.category_id
    WHERE ${whereSql}
  `).get(...params);

  const rows = db.prepare(`
    SELECT p.*, c.name as category_name, c.slug as category_slug
    FROM products p
    JOIN categories c ON c.id = p.category_id
    WHERE ${whereSql}
    ORDER BY ${orderBy}
    LIMIT ? OFFSET ?
  `).all(...params, limit, offset);

  res.json({
    products: hydrateProducts(db, rows),
    pagination: {
      page,
      limit,
      total: totalRow.total,
      totalPages: Math.max(1, Math.ceil(totalRow.total / limit))
    }
  });
};

exports.getProductBySlug = (req, res) => {
  const db = getDb();
  const row = db.prepare(`
    SELECT p.*, c.name as category_name, c.slug as category_slug
    FROM products p
    JOIN categories c ON c.id = p.category_id
    WHERE p.slug = ?
  `).get(req.params.slug);

  if (!row) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  const [product] = hydrateProducts(db, [row]);
  const reviews = db.prepare(`
    SELECT id, reviewer_name, rating, title, comment, created_at
    FROM reviews
    WHERE product_id = ? AND is_approved = 1
    ORDER BY created_at DESC
  `).all(product.id);

  const relatedRows = db.prepare(`
    SELECT p.*, c.name as category_name, c.slug as category_slug
    FROM products p
    JOIN categories c ON c.id = p.category_id
    WHERE p.category_id = ? AND p.id != ?
    ORDER BY p.is_featured DESC, p.rating DESC
    LIMIT 4
  `).all(product.category_id, product.id);

  res.json({
    product,
    reviews,
    related: hydrateProducts(db, relatedRows)
  });
};

exports.submitReview = (req, res) => {
  const productId = parseInt(req.params.id, 10);
  const rating = parseInt(req.body.rating, 10);
  const title = cleanText(req.body.title || '', 120);
  const comment = cleanText(req.body.comment || '', 1000);

  if (!productId || Number.isNaN(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ error: 'Rating must be between 1 and 5.' });
  }
  if (!comment || comment.length < 5) {
    return res.status(400).json({ error: 'Review comment must be at least 5 characters.' });
  }

  const db = getDb();
  const product = db.prepare('SELECT id FROM products WHERE id = ?').get(productId);
  if (!product) return res.status(404).json({ error: 'Product not found.' });

  const tx = db.transaction(() => {
    db.prepare(`
      INSERT INTO reviews (product_id, user_id, reviewer_name, rating, title, comment, is_approved)
      VALUES (?, ?, ?, ?, ?, ?, 1)
    `).run(productId, req.user.id, req.user.full_name, rating, title, comment);

    const stats = db.prepare(`
      SELECT COUNT(*) as cnt, ROUND(AVG(rating), 1) as avg_rating
      FROM reviews WHERE product_id = ? AND is_approved = 1
    `).get(productId);

    db.prepare('UPDATE products SET rating = ?, review_count = ? WHERE id = ?')
      .run(stats.avg_rating || 5.0, stats.cnt || 1, productId);
  });
  tx();

  res.status(201).json({ message: 'Thank you! Your review has been published.' });
};

exports.hydrateProducts = hydrateProducts;
