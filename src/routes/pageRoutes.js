const express = require('express');
const env = require('../config/env');
const { getDb } = require('../database/db');
const { hydrateProducts } = require('../controllers/shopController');
const { renderLayout } = require('../utils/layout');
const { renderBrandLogo } = require('../utils/brandLogo');
const { renderProductCard } = require('../utils/productCard');
const { getLegalPageContent } = require('../utils/legalPages');
const { escapeHtml } = require('../utils/validators');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

function getCategories(db) {
  return db.prepare(`
    SELECT c.*, COUNT(p.id) as product_count
    FROM categories c LEFT JOIN products p ON p.category_id = c.id
    GROUP BY c.id ORDER BY c.id ASC
  `).all();
}

function getSeo(db, key, fallback) {
  const row = db.prepare('SELECT * FROM seo_metadata WHERE page_key = ?').get(key);
  return row || fallback;
}

// robots.txt
router.get('/robots.txt', (_req, res) => {
  res.type('text/plain');
  res.send(`User-agent: *
Allow: /
Disallow: /admin
Disallow: /api/
Disallow: /checkout
Disallow: /account

Sitemap: ${env.SITE_URL}/sitemap.xml
`);
});

// Dynamic sitemap.xml
router.get('/sitemap.xml', (_req, res) => {
  const db = getDb();
  const categories = db.prepare('SELECT slug FROM categories').all();
  const products = db.prepare('SELECT slug, updated_at FROM products').all();
  const blogs = db.prepare('SELECT slug, updated_at FROM blogs WHERE is_published = 1').all();

  const staticPaths = ['/', '/shop', '/blog', '/about', '/contact', '/track-order', '/privacy-policy', '/terms-and-conditions', '/cookie-policy', '/gdpr'];
  const urls = [];

  for (const p of staticPaths) {
    urls.push(`<url><loc>${env.SITE_URL}${p}</loc><changefreq>${p === '/' ? 'daily' : 'weekly'}</changefreq><priority>${p === '/' ? '1.0' : '0.7'}</priority></url>`);
  }
  for (const c of categories) {
    urls.push(`<url><loc>${env.SITE_URL}/category/${escapeHtml(c.slug)}</loc><changefreq>weekly</changefreq><priority>0.8</priority></url>`);
  }
  for (const pr of products) {
    urls.push(`<url><loc>${env.SITE_URL}/product/${escapeHtml(pr.slug)}</loc><lastmod>${new Date(pr.updated_at).toISOString().split('T')[0]}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>`);
  }
  for (const b of blogs) {
    urls.push(`<url><loc>${env.SITE_URL}/blog/${escapeHtml(b.slug)}</loc><lastmod>${new Date(b.updated_at).toISOString().split('T')[0]}</lastmod><changefreq>monthly</changefreq><priority>0.8</priority></url>`);
  }

  res.type('application/xml');
  res.send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`);
});

// HOME PAGE
router.get('/', (req, res) => {
  const db = getDb();
  const categories = getCategories(db);
  const seo = getSeo(db, 'home', {
    title: 'AV — Aesthetic Ventures | Upgrade Your Everyday.',
    description: 'Buy tech accessories online at AV — Aesthetic Ventures. Minimalist desk accessories, wireless headphones, laptop accessories, and smart lifestyle gear.',
    keywords: 'buy tech accessories online, best tech accessories, minimalist desk accessories, wireless headphones'
  });

  const trending = hydrateProducts(db, db.prepare('SELECT p.*, c.name as category_name FROM products p JOIN categories c ON c.id = p.category_id WHERE p.is_trending = 1 LIMIT 4').all());
  const bestsellers = hydrateProducts(db, db.prepare('SELECT p.*, c.name as category_name FROM products p JOIN categories c ON c.id = p.category_id WHERE p.is_bestseller = 1 LIMIT 4').all());
  const newArrivals = hydrateProducts(db, db.prepare('SELECT p.*, c.name as category_name FROM products p JOIN categories c ON c.id = p.category_id WHERE p.is_new_arrival = 1 LIMIT 4').all());
  const blogs = db.prepare('SELECT id, title, slug, excerpt, featured_image, featured_image_alt, author, category, published_at FROM blogs WHERE is_published = 1 ORDER BY published_at DESC LIMIT 3').all();

  const websiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'AV — Aesthetic Ventures',
    url: env.SITE_URL,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${env.SITE_URL}/shop?q={search_term_string}`,
      'query-input': 'required name=search_term_string'
    }
  };

  const body = `
    <!-- Hero Section -->
    <section class="relative bg-midnight text-white overflow-hidden">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        <div class="space-y-6">
          <span class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-electric-orange text-xs font-semibold tracking-wider uppercase hero-animate">
            AV &mdash; Aesthetic Ventures
          </span>
          <h1 class="font-display font-bold text-4xl sm:text-5xl lg:text-6xl leading-tight hero-animate-delay-1">
            Upgrade Your <span class="text-electric-orange">Everyday.</span>
          </h1>
          <p class="text-gray-300 text-base sm:text-lg max-w-xl leading-relaxed hero-animate-delay-2">
            Precision-engineered technology accessories, minimalist desk essentials, and modern lifestyle gear crafted for creators, students, and focused workspaces.
          </p>
          <div class="flex flex-wrap gap-4 pt-2 hero-animate-delay-2">
            <a href="/shop" class="px-7 py-3.5 rounded-full bg-electric-orange hover:bg-electric-orange-hover text-white font-semibold text-sm transition-colors shadow-lg">
              Shop Now &rarr;
            </a>
            <a href="/blog" class="px-7 py-3.5 rounded-full border border-white/25 hover:border-white text-white font-semibold text-sm transition-colors">
              Explore Setup Guides
            </a>
          </div>
        </div>
        <div class="relative aspect-[3/2] w-full overflow-hidden rounded-3xl shadow-2xl border border-white/10">
          <img src="/assets/images/hero-setup.webp" alt="AV Minimalist Workspace and Tech Setup"
            onerror="this.onerror=null;this.src='/assets/images/hero-setup.svg';"
            class="w-full h-full object-cover object-center">
        </div>
      </div>
    </section>

    <!-- Featured Categories -->
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <div class="flex items-end justify-between mb-8">
        <div>
          <p class="text-xs font-bold uppercase tracking-widest text-electric-orange">Curated Collections</p>
          <h2 class="font-display font-bold text-2xl sm:text-3xl mt-1">Featured Categories</h2>
        </div>
        <a href="/shop" class="text-sm font-semibold text-midnight hover:text-electric-orange">View All &rarr;</a>
      </div>
      <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        ${categories.map((c) => `
          <a href="/category/${escapeHtml(c.slug)}" class="group bg-soft-gray hover:bg-midnight hover:text-white rounded-2xl p-4 transition-all duration-300 flex flex-col items-center text-center reveal">
            <div class="w-20 h-20 rounded-xl bg-white flex items-center justify-center overflow-hidden p-1.5 mb-3">
              <img src="${escapeHtml(c.image_url)}" alt="${escapeHtml(c.name)}" loading="lazy"
                onerror="this.onerror=null;this.src='/assets/images/product-fallback.svg';"
                class="w-full h-full object-contain object-center group-hover:scale-105 transition-transform">
            </div>
            <h3 class="font-display font-semibold text-xs sm:text-sm">${escapeHtml(c.name)}</h3>
            <span class="text-[11px] text-gray-500 group-hover:text-gray-300 mt-1">${c.product_count} items</span>
          </a>
        `).join('')}
      </div>
    </section>

    <!-- Trending Products -->
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div class="flex items-end justify-between mb-8">
        <div>
          <p class="text-xs font-bold uppercase tracking-widest text-electric-orange">Most Wanted</p>
          <h2 class="font-display font-bold text-2xl sm:text-3xl mt-1">Trending Products</h2>
        </div>
        <a href="/shop?sort=featured" class="text-sm font-semibold hover:text-electric-orange">Shop Trending &rarr;</a>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        ${trending.map(renderProductCard).join('')}
      </div>
    </section>

    <!-- Promotional Banner -->
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div class="bg-midnight text-white rounded-3xl p-8 sm:p-12 flex flex-col md:flex-row items-center justify-between gap-8 reveal">
        <div class="max-w-xl">
          <span class="text-xs font-bold uppercase tracking-widest text-electric-orange">Limited Workspace Offer</span>
          <h2 class="font-display font-bold text-2xl sm:text-4xl mt-2">Build Your Minimalist Desk Setup &amp; Save $20</h2>
          <p class="text-gray-300 text-sm sm:text-base mt-3">Apply code <strong class="text-white">DESK20</strong> at checkout on orders over $120. Includes free express shipping.</p>
        </div>
        <a href="/category/desk-essentials" class="shrink-0 px-7 py-3.5 rounded-full bg-electric-orange hover:bg-electric-orange-hover text-white font-semibold text-sm transition-colors">
          Shop Desk Essentials
        </a>
      </div>
    </section>

    <!-- Best Sellers -->
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div class="flex items-end justify-between mb-8">
        <div>
          <p class="text-xs font-bold uppercase tracking-widest text-electric-orange">Customer Favorites</p>
          <h2 class="font-display font-bold text-2xl sm:text-3xl mt-1">Best Sellers</h2>
        </div>
        <a href="/shop?sort=rating" class="text-sm font-semibold hover:text-electric-orange">Explore All &rarr;</a>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        ${bestsellers.map(renderProductCard).join('')}
      </div>
    </section>

    <!-- New Arrivals -->
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div class="flex items-end justify-between mb-8">
        <div>
          <p class="text-xs font-bold uppercase tracking-widest text-electric-orange">Just Dropped</p>
          <h2 class="font-display font-bold text-2xl sm:text-3xl mt-1">New Arrivals</h2>
        </div>
        <a href="/shop?sort=newest" class="text-sm font-semibold hover:text-electric-orange">See What's New &rarr;</a>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        ${newArrivals.map(renderProductCard).join('')}
      </div>
    </section>

    <!-- Why Choose AV -->
    <section class="bg-soft-gray py-16 mt-10">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="text-center max-w-2xl mx-auto mb-12 reveal">
          <p class="text-xs font-bold uppercase tracking-widest text-electric-orange">The AV Standard</p>
          <h2 class="font-display font-bold text-2xl sm:text-3xl mt-1">Why Choose AV &mdash; Aesthetic Ventures</h2>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div class="bg-white p-7 rounded-2xl border border-gray-200 reveal">
            <div class="w-11 h-11 rounded-xl bg-midnight text-electric-orange flex items-center justify-center font-bold text-lg mb-4">01</div>
            <h3 class="font-display font-bold text-lg mb-2">Precision Materials</h3>
            <p class="text-sm text-gray-600 leading-relaxed">CNC-machined 6061 aluminum, 600D aramid fiber, and sustainably sourced merino wool felt built to outlast trends.</p>
          </div>
          <div class="bg-white p-7 rounded-2xl border border-gray-200 reveal">
            <div class="w-11 h-11 rounded-xl bg-midnight text-electric-orange flex items-center justify-center font-bold text-lg mb-4">02</div>
            <h3 class="font-display font-bold text-lg mb-2">2-Year Warranty</h3>
            <p class="text-sm text-gray-600 leading-relaxed">Every AV accessory is backed by a straightforward 2-year replacement guarantee and responsive support.</p>
          </div>
          <div class="bg-white p-7 rounded-2xl border border-gray-200 reveal">
            <div class="w-11 h-11 rounded-xl bg-midnight text-electric-orange flex items-center justify-center font-bold text-lg mb-4">03</div>
            <h3 class="font-display font-bold text-lg mb-2">Fast, Carbon-Neutral Shipping</h3>
            <p class="text-sm text-gray-600 leading-relaxed">Plastic-free recyclable packaging and complimentary express delivery on all orders above $100.</p>
          </div>
        </div>
      </div>
    </section>

    <!-- Customer Testimonials -->
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <div class="text-center max-w-2xl mx-auto mb-10 reveal">
        <p class="text-xs font-bold uppercase tracking-widest text-electric-orange">Verified Reviews</p>
        <h2 class="font-display font-bold text-2xl sm:text-3xl mt-1">Loved by Creators &amp; Engineers</h2>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <blockquote class="p-6 rounded-2xl border border-gray-200 bg-white reveal">
          <div class="text-electric-orange text-sm mb-3">&#9733;&#9733;&#9733;&#9733;&#9733;</div>
          <p class="text-sm text-gray-700 leading-relaxed mb-4">"The Horizon Monitor Riser and Merino Felt Mat completely transformed my home office. Zero clutter, rock-solid build."</p>
          <footer class="text-xs font-semibold text-midnight">Liam Chen &mdash; Product Designer</footer>
        </blockquote>
        <blockquote class="p-6 rounded-2xl border border-gray-200 bg-white reveal">
          <div class="text-electric-orange text-sm mb-3">&#9733;&#9733;&#9733;&#9733;&#9733;</div>
          <p class="text-sm text-gray-700 leading-relaxed mb-4">"AV Studio ANC headphones easily rival brands twice the price. 45 hours of battery gets me through a full work week."</p>
          <footer class="text-xs font-semibold text-midnight">Sophia Patel &mdash; Software Engineer</footer>
        </blockquote>
        <blockquote class="p-6 rounded-2xl border border-gray-200 bg-white reveal">
          <div class="text-electric-orange text-sm mb-3">&#9733;&#9733;&#9733;&#9733;&#9733;</div>
          <p class="text-sm text-gray-700 leading-relaxed mb-4">"The 100W GaN charger and Volt Power Bank are permanent fixtures in my university backpack. Compact and super reliable."</p>
          <footer class="text-xs font-semibold text-midnight">Noah Williams &mdash; CS Student</footer>
        </blockquote>
      </div>
    </section>

    <!-- Latest Blog Articles -->
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div class="flex items-end justify-between mb-8">
        <div>
          <p class="text-xs font-bold uppercase tracking-widest text-electric-orange">AV Journal</p>
          <h2 class="font-display font-bold text-2xl sm:text-3xl mt-1">Latest Setup &amp; Tech Guides</h2>
        </div>
        <a href="/blog" class="text-sm font-semibold hover:text-electric-orange">Read All Articles &rarr;</a>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        ${blogs.map((b) => `
          <article class="bg-white border border-gray-200 rounded-2xl overflow-hidden hover:shadow-lg transition-shadow flex flex-col reveal">
            <a href="/blog/${escapeHtml(b.slug)}" class="block aspect-[16/9] w-full overflow-hidden bg-midnight">
              <img src="${escapeHtml(b.featured_image)}" alt="${escapeHtml(b.featured_image_alt)}" loading="lazy"
                onerror="this.onerror=null;this.src='/assets/images/og-default.svg';"
                class="w-full h-full object-cover object-center">
            </a>
            <div class="p-5 flex-1 flex flex-col justify-between">
              <span class="text-[11px] font-bold uppercase tracking-wider text-electric-orange">${escapeHtml(b.category)}</span>
              <h3 class="font-display font-bold text-base mt-1 mb-2"><a href="/blog/${escapeHtml(b.slug)}" class="hover:text-electric-orange transition-colors">${escapeHtml(b.title)}</a></h3>
              <p class="text-xs text-gray-600 line-clamp-2 mb-3">${escapeHtml(b.excerpt)}</p>
              <a href="/blog/${escapeHtml(b.slug)}" class="text-xs font-semibold text-midnight hover:text-electric-orange">Read Guide &rarr;</a>
            </div>
          </article>
        `).join('')}
      </div>
    </section>

    <!-- Newsletter Subscription -->
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div class="bg-soft-gray border border-gray-200 rounded-3xl p-8 sm:p-12 text-center max-w-4xl mx-auto reveal">
        <h2 class="font-display font-bold text-2xl sm:text-3xl">Join the AV Dispatch</h2>
        <p class="text-sm text-gray-600 mt-2 mb-6 max-w-lg mx-auto">Early access to limited drops, workspace inspiration, and 10% off your first order.</p>
        <form id="newsletter-form" class="flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
          <input type="email" name="email" required placeholder="Enter your email address" aria-label="Email address"
            class="flex-1 px-4 py-3 rounded-xl border border-gray-300 bg-white text-sm focus:outline-none focus:border-midnight">
          <button type="submit" class="px-6 py-3 rounded-xl bg-midnight hover:bg-electric-orange text-white text-sm font-semibold transition-colors">Subscribe</button>
        </form>
      </div>
    </section>
  `;

  res.send(renderLayout({
    title: seo.title,
    description: seo.description,
    keywords: seo.keywords,
    canonicalPath: '/',
    jsonLd: [websiteSchema],
    csrfToken: res.locals.csrfToken,
    user: req.user,
    categories,
    body
  }));
});

// SHOP & CATEGORY PAGES
function renderCatalogPage(req, res, categorySlug = '') {
  const db = getDb();
  const categories = getCategories(db);
  const activeCat = categorySlug ? categories.find((c) => c.slug === categorySlug) : null;
  if (categorySlug && !activeCat) {
    return res.status(404).send(render404(req, res, categories));
  }

  const seo = activeCat
    ? { title: activeCat.seo_title || `${activeCat.name} | AV`, description: activeCat.seo_description || activeCat.description, keywords: `${activeCat.name}, buy tech accessories online` }
    : getSeo(db, 'shop', { title: 'Shop All Tech Accessories | AV', description: 'Browse all premium tech accessories at AV.', keywords: 'buy tech accessories online' });

  const q = String(req.query.q || '').trim();
  const sort = String(req.query.sort || 'featured');
  const minPrice = req.query.minPrice || '';
  const maxPrice = req.query.maxPrice || '';

  const where = ['1=1'];
  const params = [];
  if (activeCat) { where.push('c.id = ?'); params.push(activeCat.id); }
  if (q) { where.push('(p.name LIKE ? OR p.description LIKE ?)'); params.push(`%${q}%`, `%${q}%`); }
  if (minPrice !== '' && !Number.isNaN(Number(minPrice))) { where.push('COALESCE(p.discount_price, p.price) >= ?'); params.push(Number(minPrice)); }
  if (maxPrice !== '' && !Number.isNaN(Number(maxPrice))) { where.push('COALESCE(p.discount_price, p.price) <= ?'); params.push(Number(maxPrice)); }

  let orderBy = 'p.is_featured DESC, p.id DESC';
  if (sort === 'price_asc') orderBy = 'COALESCE(p.discount_price, p.price) ASC';
  else if (sort === 'price_desc') orderBy = 'COALESCE(p.discount_price, p.price) DESC';
  else if (sort === 'rating') orderBy = 'p.rating DESC';
  else if (sort === 'newest') orderBy = 'p.created_at DESC, p.id DESC';

  const rows = db.prepare(`
    SELECT p.*, c.name as category_name, c.slug as category_slug
    FROM products p JOIN categories c ON c.id = p.category_id
    WHERE ${where.join(' AND ')}
    ORDER BY ${orderBy}
  `).all(...params);
  const products = hydrateProducts(db, rows);

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${env.SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: activeCat ? activeCat.name : 'Shop', item: `${env.SITE_URL}${activeCat ? `/category/${activeCat.slug}` : '/shop'}` }
    ]
  };

  const body = `
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <nav aria-label="Breadcrumb" class="text-xs text-gray-500 mb-4 flex items-center gap-2">
        <a href="/" class="hover:text-midnight">Home</a> <span>/</span>
        ${activeCat ? `<a href="/shop" class="hover:text-midnight">Shop</a> <span>/</span> <span class="text-midnight font-semibold">${escapeHtml(activeCat.name)}</span>` : '<span class="text-midnight font-semibold">Shop All</span>'}
      </nav>

      <div class="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-gray-200">
        <div>
          <h1 class="font-display font-bold text-3xl sm:text-4xl">${escapeHtml(activeCat ? activeCat.name : 'All Products')}</h1>
          <p class="text-sm text-gray-600 mt-2 max-w-2xl">${escapeHtml(activeCat ? activeCat.description : 'Explore our complete lineup of minimalist tech accessories, desk essentials, and everyday carry gear.')}</p>
        </div>
        <span class="text-xs font-semibold text-gray-500">${products.length} products</span>
      </div>

      <form method="GET" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 py-6">
        <input type="search" name="q" value="${escapeHtml(q)}" placeholder="Search products..." class="px-4 py-2.5 rounded-xl border border-gray-300 text-sm">
        <input type="number" name="minPrice" value="${escapeHtml(minPrice)}" placeholder="Min Price ($)" min="0" class="px-4 py-2.5 rounded-xl border border-gray-300 text-sm">
        <input type="number" name="maxPrice" value="${escapeHtml(maxPrice)}" placeholder="Max Price ($)" min="0" class="px-4 py-2.5 rounded-xl border border-gray-300 text-sm">
        <select name="sort" class="px-4 py-2.5 rounded-xl border border-gray-300 text-sm bg-white">
          <option value="featured" ${sort === 'featured' ? 'selected' : ''}>Sort: Featured</option>
          <option value="newest" ${sort === 'newest' ? 'selected' : ''}>Sort: Newest</option>
          <option value="price_asc" ${sort === 'price_asc' ? 'selected' : ''}>Price: Low to High</option>
          <option value="price_desc" ${sort === 'price_desc' ? 'selected' : ''}>Price: High to Low</option>
          <option value="rating" ${sort === 'rating' ? 'selected' : ''}>Highest Rated</option>
        </select>
        <button type="submit" class="px-5 py-2.5 rounded-xl bg-midnight hover:bg-electric-orange text-white text-sm font-semibold transition-colors">Apply Filters</button>
      </form>

      <div class="flex flex-wrap gap-2 mb-8">
        <a href="/shop" class="px-4 py-1.5 rounded-full text-xs font-semibold ${!activeCat ? 'bg-midnight text-white' : 'bg-soft-gray text-gray-700 hover:bg-gray-200'}">All</a>
        ${categories.map((c) => `
          <a href="/category/${escapeHtml(c.slug)}" class="px-4 py-1.5 rounded-full text-xs font-semibold ${activeCat?.id === c.id ? 'bg-midnight text-white' : 'bg-soft-gray text-gray-700 hover:bg-gray-200'}">${escapeHtml(c.name)}</a>
        `).join('')}
      </div>

      ${products.length
        ? `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">${products.map(renderProductCard).join('')}</div>`
        : `<div class="text-center py-20 bg-soft-gray rounded-2xl"><p class="font-display font-semibold text-lg">No matching products found.</p><a href="/shop" class="inline-block mt-4 px-5 py-2.5 rounded-full bg-midnight text-white text-xs font-semibold">Reset Filters</a></div>`
      }
    </section>
  `;

  res.send(renderLayout({
    title: seo.title,
    description: seo.description,
    keywords: seo.keywords,
    canonicalPath: activeCat ? `/category/${activeCat.slug}` : '/shop',
    jsonLd: [breadcrumbSchema],
    csrfToken: res.locals.csrfToken,
    user: req.user,
    categories,
    body
  }));
}

router.get('/shop', (req, res) => renderCatalogPage(req, res, ''));
router.get('/category/:slug', (req, res) => renderCatalogPage(req, res, req.params.slug));

// PRODUCT DETAIL PAGE
router.get('/product/:slug', (req, res) => {
  const db = getDb();
  const categories = getCategories(db);
  const row = db.prepare(`
    SELECT p.*, c.name as category_name, c.slug as category_slug
    FROM products p JOIN categories c ON c.id = p.category_id
    WHERE p.slug = ?
  `).get(req.params.slug);

  if (!row) return res.status(404).send(render404(req, res, categories));

  const [product] = hydrateProducts(db, [row]);
  const reviews = db.prepare('SELECT id, reviewer_name, rating, title, comment, created_at FROM reviews WHERE product_id = ? AND is_approved = 1 ORDER BY created_at DESC').all(product.id);
  const related = hydrateProducts(db, db.prepare('SELECT p.*, c.name as category_name FROM products p JOIN categories c ON c.id = p.category_id WHERE p.category_id = ? AND p.id != ? LIMIT 4').all(product.category_id, product.id));

  const effectivePrice = product.discount_price !== null ? product.discount_price : product.price;
  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    image: product.images.map((i) => `${env.SITE_URL}${i.image_url}`),
    description: product.description,
    sku: product.sku,
    brand: { '@type': 'Brand', name: 'AV — Aesthetic Ventures' },
    offers: {
      '@type': 'Offer',
      url: `${env.SITE_URL}/product/${product.slug}`,
      priceCurrency: 'USD',
      price: Number(effectivePrice).toFixed(2),
      availability: product.stock_quantity > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock'
    },
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: Number(product.rating || 4.8).toFixed(1),
      reviewCount: Math.max(1, product.review_count || reviews.length || 1)
    }
  };
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${env.SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: product.category_name, item: `${env.SITE_URL}/category/${product.category_slug}` },
      { '@type': 'ListItem', position: 3, name: product.name, item: `${env.SITE_URL}/product/${product.slug}` }
    ]
  };

  const specsRows = Object.entries(product.specifications || {}).map(([k, v]) =>
    `<tr class="border-b border-gray-100"><th class="py-2.5 pr-4 text-left text-xs font-semibold text-gray-500 uppercase w-1/3">${escapeHtml(k)}</th><td class="py-2.5 text-sm text-midnight">${escapeHtml(String(v))}</td></tr>`
  ).join('');

  const body = `
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <nav aria-label="Breadcrumb" class="text-xs text-gray-500 mb-6 flex items-center gap-2 flex-wrap">
        <a href="/" class="hover:text-midnight">Home</a> <span>/</span>
        <a href="/category/${escapeHtml(product.category_slug)}" class="hover:text-midnight">${escapeHtml(product.category_name)}</a> <span>/</span>
        <span class="text-midnight font-semibold">${escapeHtml(product.name)}</span>
      </nav>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
        <!-- Gallery -->
        <div class="space-y-4">
          <div class="product-image-zoom bg-soft-gray rounded-3xl overflow-hidden border border-gray-200 aspect-square flex items-center justify-center p-6">
            <img id="main-product-img" src="${escapeHtml(product.primary_image)}" alt="${escapeHtml(product.name)}"
              onerror="this.onerror=null;this.src='/assets/images/product-fallback.svg';"
              class="w-full h-full object-contain object-center">
          </div>
          <div class="grid grid-cols-4 gap-3">
            ${product.images.map((img, idx) => `
              <button type="button" onclick="document.getElementById('main-product-img').src='${escapeHtml(img.image_url)}'"
                class="rounded-xl overflow-hidden border ${idx === 0 ? 'border-midnight' : 'border-gray-200'} hover:border-electric-orange aspect-square bg-soft-gray flex items-center justify-center p-1.5">
                <img src="${escapeHtml(img.image_url)}" alt="${escapeHtml(img.alt_text || product.name)}" loading="lazy"
                  onerror="this.onerror=null;this.src='/assets/images/product-fallback.svg';"
                  class="w-full h-full object-contain object-center">
              </button>
            `).join('')}
          </div>
        </div>

        <!-- Product Info -->
        <div class="space-y-6">
          <div>
            <span class="text-xs font-bold uppercase tracking-widest text-electric-orange">${escapeHtml(product.category_name)}</span>
            <h1 class="font-display font-bold text-3xl sm:text-4xl mt-1">${escapeHtml(product.name)}</h1>
            <div class="flex items-center gap-3 mt-3 text-sm text-gray-600">
              <span class="text-electric-orange font-bold">&#9733; ${Number(product.rating).toFixed(1)}</span>
              <span>(${reviews.length} reviews)</span>
              <span>&bull;</span>
              <span>SKU: <code class="text-xs">${escapeHtml(product.sku)}</code></span>
            </div>
          </div>

          <div class="flex items-baseline gap-3">
            <span class="font-display font-bold text-3xl text-midnight">$${Number(effectivePrice).toFixed(2)}</span>
            ${product.discount_price !== null && product.discount_price < product.price
              ? `<span class="text-lg text-gray-400 line-through">$${Number(product.price).toFixed(2)}</span>` : ''}
            <span class="ml-auto text-xs font-semibold px-3 py-1 rounded-full ${product.stock_quantity > 0 ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}">
              ${product.stock_quantity > 0 ? `In Stock (${product.stock_quantity} available)` : 'Out of Stock'}
            </span>
          </div>

          <p class="text-gray-700 leading-relaxed">${escapeHtml(product.description)}</p>

          <div class="flex flex-wrap items-center gap-3 pt-2">
            <div class="flex items-center border border-gray-300 rounded-xl">
              <button type="button" onclick="const i=document.getElementById('detail-qty');i.value=Math.max(1,Number(i.value)-1)" class="px-3.5 py-2.5 text-sm font-bold">-</button>
              <input id="detail-qty" type="number" value="1" min="1" max="${product.stock_quantity || 1}" class="w-12 text-center text-sm font-semibold focus:outline-none">
              <button type="button" onclick="const i=document.getElementById('detail-qty');i.value=Math.min(${product.stock_quantity || 1},Number(i.value)+1)" class="px-3.5 py-2.5 text-sm font-bold">+</button>
            </div>
            <button type="button" id="detail-add-cart" data-product-id="${product.id}"
              class="flex-1 py-3 px-6 rounded-xl bg-electric-orange hover:bg-electric-orange-hover text-white font-semibold text-sm transition-colors">
              Add to Cart
            </button>
            <button type="button" data-wishlist-id="${product.id}"
              class="p-3 rounded-xl border border-gray-300 hover:border-midnight transition-colors" aria-label="Save to Wishlist">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/></svg>
            </button>
          </div>

          ${specsRows ? `
            <div class="pt-6 border-t border-gray-200">
              <h2 class="font-display font-bold text-base mb-3">Technical Specifications</h2>
              <table class="w-full">${specsRows}</table>
            </div>
          ` : ''}
        </div>
      </div>

      <!-- Reviews -->
      <section class="mt-16 pt-12 border-t border-gray-200 grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div class="lg:col-span-2 space-y-4">
          <h2 class="font-display font-bold text-2xl">Customer Reviews (${reviews.length})</h2>
          ${reviews.length ? reviews.map((r) => `
            <div class="p-5 rounded-2xl border border-gray-200 bg-white">
              <div class="flex items-center justify-between mb-2">
                <span class="font-semibold text-sm">${escapeHtml(r.reviewer_name)}</span>
                <span class="text-electric-orange text-sm font-bold">${'&#9733;'.repeat(r.rating)}</span>
              </div>
              ${r.title ? `<h3 class="font-semibold text-sm mb-1">${escapeHtml(r.title)}</h3>` : ''}
              <p class="text-sm text-gray-600">${escapeHtml(r.comment)}</p>
            </div>
          `).join('') : '<p class="text-sm text-gray-500">No reviews yet. Be the first to review this product.</p>'}
        </div>

        <div class="bg-soft-gray p-6 rounded-2xl border border-gray-200 h-fit">
          <h3 class="font-display font-bold text-lg mb-3">Write a Review</h3>
          ${req.user ? `
            <form id="product-review-form" data-product-id="${product.id}" class="space-y-3">
              <div>
                <label class="block text-xs font-semibold uppercase mb-1">Rating</label>
                <select name="rating" class="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm bg-white">
                  <option value="5">5 Stars — Exceptional</option>
                  <option value="4">4 Stars — Great</option>
                  <option value="3">3 Stars — Good</option>
                  <option value="2">2 Stars — Fair</option>
                  <option value="1">1 Star — Poor</option>
                </select>
              </div>
              <input type="text" name="title" placeholder="Review headline" class="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm">
              <textarea name="comment" rows="3" required placeholder="Share your experience..." class="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm"></textarea>
              <button type="submit" class="w-full py-2.5 rounded-xl bg-midnight hover:bg-electric-orange text-white text-sm font-semibold transition-colors">Submit Review</button>
            </form>
          ` : `<p class="text-sm text-gray-600 mb-3">Please sign in to leave a verified review.</p><a href="/login?next=/product/${escapeHtml(product.slug)}" class="inline-block px-4 py-2 rounded-xl bg-midnight text-white text-xs font-semibold">Sign In</a>`}
        </div>
      </section>

      <!-- Related Products -->
      ${related.length ? `
        <section class="mt-16 pt-12 border-t border-gray-200">
          <h2 class="font-display font-bold text-2xl mb-6">You May Also Like</h2>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">${related.map(renderProductCard).join('')}</div>
        </section>
      ` : ''}
    </section>
  `;

  res.send(renderLayout({
    title: product.seo_title || `${product.name} | AV — Aesthetic Ventures`,
    description: product.seo_description || product.description.slice(0, 155),
    canonicalPath: `/product/${product.slug}`,
    ogType: 'product',
    ogImage: product.primary_image,
    jsonLd: [productSchema, breadcrumbSchema],
    csrfToken: res.locals.csrfToken,
    user: req.user,
    categories,
    body
  }));
});

// BLOG LISTING & DETAIL PAGES
router.get('/blog', (req, res) => {
  const db = getDb();
  const categories = getCategories(db);
  const seo = getSeo(db, 'blog', { title: 'AV Journal | Tech Guides & Setup Inspiration', description: 'Original guides on minimalist desk setups, student tech, and productivity.', keywords: 'minimalist desk setup, best accessories for students' });
  const blogs = db.prepare('SELECT * FROM blogs WHERE is_published = 1 ORDER BY published_at DESC').all();

  const body = `
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div class="max-w-2xl mb-10">
        <span class="text-xs font-bold uppercase tracking-widest text-electric-orange">AV Editorial</span>
        <h1 class="font-display font-bold text-3xl sm:text-4xl mt-1">The Aesthetic Ventures Journal</h1>
        <p class="text-gray-600 mt-2">In-depth buying guides, workspace architecture tips, and everyday carry breakdowns.</p>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        ${blogs.map((b) => `
          <article class="bg-white border border-gray-200 rounded-2xl overflow-hidden hover:shadow-xl transition-shadow flex flex-col">
            <a href="/blog/${escapeHtml(b.slug)}" class="block aspect-[16/9] w-full overflow-hidden bg-midnight">
              <img src="${escapeHtml(b.featured_image)}" alt="${escapeHtml(b.featured_image_alt)}" loading="lazy"
                onerror="this.onerror=null;this.src='/assets/images/og-default.svg';"
                class="w-full h-full object-cover object-center">
            </a>
            <div class="p-6 flex-1 flex flex-col justify-between">
              <div>
                <span class="text-[11px] font-bold uppercase tracking-wider text-electric-orange">${escapeHtml(b.category)}</span>
                <h2 class="font-display font-bold text-xl mt-1 mb-2"><a href="/blog/${escapeHtml(b.slug)}" class="hover:text-electric-orange transition-colors">${escapeHtml(b.title)}</a></h2>
                <p class="text-sm text-gray-600 mb-4">${escapeHtml(b.excerpt)}</p>
              </div>
              <div class="flex items-center justify-between text-xs text-gray-500 pt-4 border-t border-gray-100">
                <span>${escapeHtml(b.author)}</span>
                <a href="/blog/${escapeHtml(b.slug)}" class="font-semibold text-midnight hover:text-electric-orange">Read More &rarr;</a>
              </div>
            </div>
          </article>
        `).join('')}
      </div>
    </section>
  `;

  res.send(renderLayout({
    title: seo.title, description: seo.description, keywords: seo.keywords, canonicalPath: '/blog',
    csrfToken: res.locals.csrfToken, user: req.user, categories, body
  }));
});

router.get('/blog/:slug', (req, res) => {
  const db = getDb();
  const categories = getCategories(db);
  const blog = db.prepare('SELECT * FROM blogs WHERE slug = ? AND is_published = 1').get(req.params.slug);
  if (!blog) return res.status(404).send(render404(req, res, categories));

  const related = db.prepare('SELECT id, title, slug, excerpt, featured_image, category FROM blogs WHERE is_published = 1 AND id != ? LIMIT 3').all(blog.id);

  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: blog.title,
    description: blog.seo_description || blog.excerpt,
    image: `${env.SITE_URL}${blog.featured_image}`,
    author: { '@type': 'Person', name: blog.author },
    publisher: { '@type': 'Organization', name: 'AV — Aesthetic Ventures', logo: { '@type': 'ImageObject', url: `${env.SITE_URL}/assets/images/av-logo.svg` } },
    datePublished: new Date(blog.published_at).toISOString(),
    dateModified: new Date(blog.updated_at).toISOString()
  };
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${env.SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'Journal', item: `${env.SITE_URL}/blog` },
      { '@type': 'ListItem', position: 3, name: blog.title, item: `${env.SITE_URL}/blog/${blog.slug}` }
    ]
  };

  const body = `
    <article class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <nav aria-label="Breadcrumb" class="text-xs text-gray-500 mb-6 flex items-center gap-2">
        <a href="/" class="hover:text-midnight">Home</a> <span>/</span>
        <a href="/blog" class="hover:text-midnight">Journal</a> <span>/</span>
        <span class="text-midnight font-semibold truncate">${escapeHtml(blog.title)}</span>
      </nav>
      <span class="text-xs font-bold uppercase tracking-widest text-electric-orange">${escapeHtml(blog.category)}</span>
      <h1 class="font-display font-bold text-3xl sm:text-4xl mt-2 mb-4">${escapeHtml(blog.title)}</h1>
      <div class="flex items-center gap-3 text-xs text-gray-500 mb-8">
        <span>By <strong class="text-midnight">${escapeHtml(blog.author)}</strong></span>
        <span>&bull;</span>
        <time datetime="${new Date(blog.published_at).toISOString()}">${new Date(blog.published_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</time>
      </div>
      <img src="${escapeHtml(blog.featured_image)}" alt="${escapeHtml(blog.featured_image_alt)}"
        onerror="this.onerror=null;this.src='/assets/images/og-default.svg';"
        class="w-full aspect-[16/9] object-cover object-center rounded-3xl mb-8 shadow-md">
      <div class="prose max-w-none space-y-4 text-gray-800 leading-relaxed [&_h2]:font-display [&_h2]:font-bold [&_h2]:text-2xl [&_h2]:mt-8 [&_h2]:mb-3 [&_h3]:font-display [&_h3]:font-bold [&_h3]:text-xl [&_h3]:mt-6 [&_a]:text-electric-orange [&_a]:underline [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-2">
        ${blog.content}
      </div>

      ${related.length ? `
        <section class="mt-16 pt-10 border-t border-gray-200">
          <h2 class="font-display font-bold text-2xl mb-6">Related Articles</h2>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
            ${related.map((r) => `
              <a href="/blog/${escapeHtml(r.slug)}" class="block p-4 rounded-2xl border border-gray-200 hover:border-midnight transition-colors">
                <span class="text-[10px] font-bold uppercase text-electric-orange">${escapeHtml(r.category)}</span>
                <h3 class="font-display font-semibold text-sm mt-1">${escapeHtml(r.title)}</h3>
              </a>
            `).join('')}
          </div>
        </section>
      ` : ''}
    </article>
  `;

  res.send(renderLayout({
    title: blog.seo_title || `${blog.title} | AV Journal`,
    description: blog.seo_description || blog.excerpt,
    keywords: blog.tags,
    canonicalPath: `/blog/${blog.slug}`,
    ogType: 'article',
    ogImage: blog.featured_image,
    jsonLd: [articleSchema, breadcrumbSchema],
    csrfToken: res.locals.csrfToken,
    user: req.user,
    categories,
    body
  }));
});

// CART, WISHLIST, CHECKOUT
router.get('/cart', (req, res) => {
  const categories = getCategories(getDb());
  const body = `
    <section class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 class="font-display font-bold text-3xl mb-8">Shopping Cart</h1>
      <div id="cart-page-container" class="space-y-6">
        <div class="skeleton h-32 rounded-2xl"></div>
      </div>
    </section>
  `;
  res.send(renderLayout({ title: 'Shopping Cart | AV — Aesthetic Ventures', description: 'Review your AV shopping cart.', canonicalPath: '/cart', noindex: true, csrfToken: res.locals.csrfToken, user: req.user, categories, body }));
});

router.get('/wishlist', (req, res) => {
  const categories = getCategories(getDb());
  const body = `
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 class="font-display font-bold text-3xl mb-8">My Wishlist</h1>
      <div id="wishlist-page-container" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        ${req.user ? '<div class="skeleton h-72 rounded-2xl"></div>' : '<div class="col-span-full p-8 bg-soft-gray rounded-2xl text-center"><p class="mb-4">Sign in to view and manage your saved wishlist items.</p><a href="/login?next=/wishlist" class="px-6 py-2.5 rounded-full bg-midnight text-white text-sm font-semibold">Sign In</a></div>'}
      </div>
    </section>
  `;
  res.send(renderLayout({ title: 'Wishlist | AV — Aesthetic Ventures', description: 'Your saved AV products.', canonicalPath: '/wishlist', noindex: true, csrfToken: res.locals.csrfToken, user: req.user, categories, body }));
});

router.get('/checkout', (req, res) => {
  const categories = getCategories(getDb());
  const u = req.user || {};
  const body = `
    <section class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div class="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="flex items-center gap-4">
          ${renderBrandLogo({ theme: 'light', compact: true, href: '/' })}
          <div class="border-l border-gray-200 pl-4">
            <h1 class="font-display font-bold text-2xl sm:text-3xl">Checkout</h1>
            <p class="text-sm text-gray-600">Complete your order using our Demo Payment Mode.</p>
          </div>
        </div>
        <span class="px-3 py-1.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold self-start sm:self-center">DEMO PAYMENT MODE &mdash; No Real Charges</span>
      </div>

      <div id="checkout-wrapper" class="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <form id="checkout-form" class="lg:col-span-7 space-y-5 bg-white p-6 sm:p-8 rounded-2xl border border-gray-200">
          <h2 class="font-display font-bold text-lg">Shipping Details</h2>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold uppercase mb-1">Full Name</label>
              <input type="text" name="customer_name" required value="${escapeHtml(u.full_name || '')}" class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm">
            </div>
            <div>
              <label class="block text-xs font-semibold uppercase mb-1">Email Address</label>
              <input type="email" name="customer_email" required value="${escapeHtml(u.email || '')}" class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm">
            </div>
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase mb-1">Contact Number</label>
            <input type="tel" name="customer_phone" required value="${escapeHtml(u.contact_number || '')}" class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm">
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase mb-1">Shipping Address</label>
            <input type="text" name="shipping_address" required value="${escapeHtml(u.address || '')}" class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm">
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label class="block text-xs font-semibold uppercase mb-1">City</label>
              <input type="text" name="city" required class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm">
            </div>
            <div>
              <label class="block text-xs font-semibold uppercase mb-1">Postal Code</label>
              <input type="text" name="postal_code" required class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm">
            </div>
            <div>
              <label class="block text-xs font-semibold uppercase mb-1">Country</label>
              <input type="text" name="country" value="United States" required class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm">
            </div>
          </div>

          <h2 class="font-display font-bold text-lg pt-4 border-t border-gray-100">Demo Payment Method</h2>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
            <label class="p-3 rounded-xl border border-gray-300 flex items-center gap-2 cursor-pointer">
              <input type="radio" name="payment_method" value="demo_card" checked class="accent-electric-orange">
              <span>Demo Card</span>
            </label>
            <label class="p-3 rounded-xl border border-gray-300 flex items-center gap-2 cursor-pointer">
              <input type="radio" name="payment_method" value="demo_upi" class="accent-electric-orange">
              <span>Demo Wallet</span>
            </label>
            <label class="p-3 rounded-xl border border-gray-300 flex items-center gap-2 cursor-pointer">
              <input type="radio" name="payment_method" value="demo_cod" class="accent-electric-orange">
              <span>Demo Pay on Delivery</span>
            </label>
          </div>
          <input type="hidden" name="coupon_code" id="checkout-coupon-hidden" value="">
          <button type="submit" class="w-full py-3.5 rounded-xl bg-electric-orange hover:bg-electric-orange-hover text-white font-semibold text-sm transition-colors">
            Place Demo Order
          </button>
        </form>

        <aside class="lg:col-span-5 bg-soft-gray p-6 sm:p-8 rounded-2xl border border-gray-200 h-fit space-y-5">
          <h2 class="font-display font-bold text-lg">Order Summary</h2>
          <div id="checkout-items-summary" class="space-y-3 text-sm"></div>
          <div class="flex gap-2 pt-3 border-t border-gray-200">
            <input type="text" id="coupon-input" placeholder="Coupon (e.g. AV10, DESK20)" class="flex-1 px-3 py-2 rounded-xl border border-gray-300 bg-white text-sm uppercase">
            <button type="button" id="apply-coupon-btn" class="px-4 py-2 rounded-xl bg-midnight text-white text-xs font-semibold">Apply</button>
          </div>
          <div id="checkout-totals" class="space-y-2 text-sm pt-3 border-t border-gray-200"></div>
        </aside>
      </div>
    </section>
  `;
  res.send(renderLayout({ title: 'Checkout | AV — Aesthetic Ventures', description: 'Complete your demo order at AV.', canonicalPath: '/checkout', noindex: true, csrfToken: res.locals.csrfToken, user: req.user, categories, body }));
});

// AUTH & ACCOUNT PAGES
router.get('/login', (req, res) => {
  if (req.user) return res.redirect(req.user.role === 'admin' ? '/admin' : '/account');
  const categories = getCategories(getDb());
  const body = `
    <section class="max-w-md mx-auto px-4 py-16">
      <div class="bg-white p-8 rounded-3xl border border-gray-200 shadow-sm">
        <div class="mb-6">${renderBrandLogo({ theme: 'light', compact: false, href: '/' })}</div>
        <h1 class="font-display font-bold text-2xl mb-2">Welcome Back</h1>
        <p class="text-sm text-gray-600 mb-6">Sign in to your AV — Aesthetic Ventures account.</p>
        <form id="login-form" class="space-y-4">
          <div>
            <label class="block text-xs font-semibold uppercase mb-1">Email</label>
            <input type="email" name="email" required class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm">
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase mb-1">Password</label>
            <input type="password" name="password" required class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm">
          </div>
          <button type="submit" class="w-full py-3 rounded-xl bg-midnight hover:bg-electric-orange text-white font-semibold text-sm transition-colors">Sign In</button>
        </form>
        <p class="text-xs text-center text-gray-600 mt-6">New to AV? <a href="/register" class="text-electric-orange font-semibold">Create an account</a></p>
      </div>
    </section>
  `;
  res.send(renderLayout({ title: 'Sign In | AV — Aesthetic Ventures', description: 'Sign in to your AV account.', canonicalPath: '/login', noindex: true, csrfToken: res.locals.csrfToken, user: req.user, categories, body }));
});

router.get('/register', (req, res) => {
  if (req.user) return res.redirect('/account');
  const categories = getCategories(getDb());
  const body = `
    <section class="max-w-lg mx-auto px-4 py-14">
      <div class="bg-white p-8 rounded-3xl border border-gray-200 shadow-sm">
        <div class="mb-6">${renderBrandLogo({ theme: 'light', compact: false, href: '/' })}</div>
        <h1 class="font-display font-bold text-2xl mb-2">Create Your AV Account</h1>
        <p class="text-sm text-gray-600 mb-6">Save your wishlist, track orders, and check out faster.</p>
        <form id="register-form" class="space-y-4">
          <div>
            <label class="block text-xs font-semibold uppercase mb-1">Full Name</label>
            <input type="text" name="full_name" required class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm">
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase mb-1">Email</label>
            <input type="email" name="email" required class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm">
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase mb-1">Contact Number</label>
            <input type="tel" name="contact_number" required class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm">
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase mb-1">Address</label>
            <input type="text" name="address" required class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm">
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase mb-1">Password (min 6 chars)</label>
            <input type="password" name="password" required minlength="6" class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm">
          </div>
          <button type="submit" class="w-full py-3 rounded-xl bg-electric-orange hover:bg-electric-orange-hover text-white font-semibold text-sm transition-colors">Create Account</button>
        </form>
        <p class="text-xs text-center text-gray-600 mt-6">Already have an account? <a href="/login" class="text-midnight font-semibold underline">Sign in</a></p>
      </div>
    </section>
  `;
  res.send(renderLayout({ title: 'Register | AV — Aesthetic Ventures', description: 'Create your AV customer account.', canonicalPath: '/register', noindex: true, csrfToken: res.locals.csrfToken, user: req.user, categories, body }));
});

router.get('/account', requireAuth, (req, res) => {
  const categories = getCategories(getDb());
  const u = req.user;
  const body = `
    <section class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div class="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 class="font-display font-bold text-3xl">My Account</h1>
          <p class="text-sm text-gray-600">Welcome back, ${escapeHtml(u.full_name)}</p>
        </div>
        <div class="flex gap-3">
          <a href="/orders" class="px-4 py-2 rounded-xl bg-soft-gray text-sm font-semibold hover:bg-gray-200">My Orders</a>
          ${u.role === 'admin' ? '<a href="/admin" class="px-4 py-2 rounded-xl bg-electric-orange text-white text-sm font-semibold">Admin Dashboard</a>' : ''}
          <button type="button" id="logout-btn" class="px-4 py-2 rounded-xl border border-gray-300 text-sm font-semibold hover:border-midnight">Logout</button>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
        <form id="profile-form" class="bg-white p-6 rounded-2xl border border-gray-200 space-y-4">
          <h2 class="font-display font-bold text-lg">Edit Profile</h2>
          <div>
            <label class="block text-xs font-semibold uppercase mb-1">Full Name</label>
            <input type="text" name="full_name" value="${escapeHtml(u.full_name)}" required class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm">
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase mb-1">Email</label>
            <input type="email" value="${escapeHtml(u.email)}" disabled class="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-soft-gray text-sm text-gray-500">
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase mb-1">Contact Number</label>
            <input type="text" name="contact_number" value="${escapeHtml(u.contact_number)}" required class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm">
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase mb-1">Address</label>
            <input type="text" name="address" value="${escapeHtml(u.address)}" required class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm">
          </div>
          <button type="submit" class="px-5 py-2.5 rounded-xl bg-midnight text-white text-sm font-semibold hover:bg-electric-orange transition-colors">Save Profile</button>
        </form>

        <form id="password-form" class="bg-white p-6 rounded-2xl border border-gray-200 space-y-4 h-fit">
          <h2 class="font-display font-bold text-lg">Change Password</h2>
          <div>
            <label class="block text-xs font-semibold uppercase mb-1">Current Password</label>
            <input type="password" name="current_password" required class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm">
          </div>
          <div>
            <label class="block text-xs font-semibold uppercase mb-1">New Password</label>
            <input type="password" name="new_password" required minlength="6" class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm">
          </div>
          <button type="submit" class="px-5 py-2.5 rounded-xl bg-midnight text-white text-sm font-semibold hover:bg-electric-orange transition-colors">Update Password</button>
        </form>
      </div>
    </section>
  `;
  res.send(renderLayout({ title: 'My Account | AV — Aesthetic Ventures', description: 'Manage your AV profile.', canonicalPath: '/account', noindex: true, csrfToken: res.locals.csrfToken, user: req.user, categories, body }));
});

router.get('/orders', requireAuth, (req, res) => {
  const categories = getCategories(getDb());
  const body = `
    <section class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 class="font-display font-bold text-3xl mb-8">My Orders</h1>
      <div id="my-orders-container" class="space-y-4"><div class="skeleton h-28 rounded-2xl"></div></div>
    </section>
  `;
  res.send(renderLayout({ title: 'My Orders | AV — Aesthetic Ventures', description: 'View your AV order history.', canonicalPath: '/orders', noindex: true, csrfToken: res.locals.csrfToken, user: req.user, categories, body }));
});

router.get('/track-order', (req, res) => {
  const categories = getCategories(getDb());
  const orderNum = String(req.query.order || '').trim();
  const body = `
    <section class="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 class="font-display font-bold text-3xl mb-2">Track Your Order</h1>
      <p class="text-sm text-gray-600 mb-6">Enter your AV order number (e.g. <code>AV-2026-1001</code>) to check real-time fulfillment status.</p>
      <form id="track-order-form" class="flex gap-3 mb-8">
        <input type="text" name="order_number" value="${escapeHtml(orderNum)}" required placeholder="AV-2026-XXXXX" class="flex-1 px-4 py-3 rounded-xl border border-gray-300 text-sm uppercase">
        <button type="submit" class="px-6 py-3 rounded-xl bg-midnight hover:bg-electric-orange text-white text-sm font-semibold transition-colors">Track</button>
      </form>
      <div id="track-order-result"></div>
    </section>
  `;
  res.send(renderLayout({ title: 'Order Tracking | AV — Aesthetic Ventures', description: 'Track your AV — Aesthetic Ventures order status.', canonicalPath: '/track-order', csrfToken: res.locals.csrfToken, user: req.user, categories, body }));
});

// ABOUT & CONTACT
router.get('/about', (req, res) => {
  const db = getDb();
  const categories = getCategories(db);
  const seo = getSeo(db, 'about', { title: 'About Us | AV — Aesthetic Ventures', description: 'Our story and design philosophy.', keywords: 'Aesthetic Ventures' });
  const body = `
    <section class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
      <div>
        <span class="text-xs font-bold uppercase tracking-widest text-electric-orange">Our Philosophy</span>
        <h1 class="font-display font-bold text-4xl mt-2">Designed to Upgrade Your Everyday.</h1>
        <p class="text-gray-600 text-lg mt-4 leading-relaxed">AV — Aesthetic Ventures was founded on a simple conviction: the tools you touch every day should feel calm, intentional, and enduring.</p>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div class="p-6 rounded-2xl bg-soft-gray"><h2 class="font-display font-bold text-lg mb-2">Minimalist Form</h2><p class="text-sm text-gray-600">Clean silhouettes in Midnight Black, Pure White, and subtle Electric Orange accents.</p></div>
        <div class="p-6 rounded-2xl bg-soft-gray"><h2 class="font-display font-bold text-lg mb-2">Honest Materials</h2><p class="text-sm text-gray-600">Anodized aluminum, merino wool felt, and aramid fiber engineered for daily longevity.</p></div>
        <div class="p-6 rounded-2xl bg-soft-gray"><h2 class="font-display font-bold text-lg mb-2">Focused Utility</h2><p class="text-sm text-gray-600">Every product removes friction from your desk, commute, or creative workflow.</p></div>
      </div>
    </section>
  `;
  res.send(renderLayout({ title: seo.title, description: seo.description, keywords: seo.keywords, canonicalPath: '/about', csrfToken: res.locals.csrfToken, user: req.user, categories, body }));
});

router.get('/contact', (req, res) => {
  const db = getDb();
  const categories = getCategories(db);
  const seo = getSeo(db, 'contact', { title: 'Contact Us | AV — Aesthetic Ventures', description: 'Get in touch with AV support.', keywords: 'contact AV' });
  const body = `
    <section class="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <h1 class="font-display font-bold text-3xl mb-2">Contact Us</h1>
      <p class="text-sm text-gray-600 mb-8">Have a question about an order, product compatibility, or privacy? Send us a message.</p>
      <form id="contact-form" class="bg-white p-8 rounded-2xl border border-gray-200 space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div><label class="block text-xs font-semibold uppercase mb-1">Name</label><input type="text" name="name" required class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm"></div>
          <div><label class="block text-xs font-semibold uppercase mb-1">Email</label><input type="email" name="email" required class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm"></div>
        </div>
        <div><label class="block text-xs font-semibold uppercase mb-1">Subject</label><input type="text" name="subject" required class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm"></div>
        <div><label class="block text-xs font-semibold uppercase mb-1">Message</label><textarea name="message" rows="5" required minlength="10" class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm"></textarea></div>
        <button type="submit" class="px-6 py-3 rounded-xl bg-electric-orange hover:bg-electric-orange-hover text-white text-sm font-semibold transition-colors">Send Message</button>
      </form>
    </section>
  `;
  res.send(renderLayout({ title: seo.title, description: seo.description, keywords: seo.keywords, canonicalPath: '/contact', csrfToken: res.locals.csrfToken, user: req.user, categories, body }));
});

// LEGAL PAGES
const legalRoutes = [
  { path: '/privacy-policy', key: 'privacy' },
  { path: '/terms-and-conditions', key: 'terms' },
  { path: '/cookie-policy', key: 'cookies' },
  { path: '/gdpr', key: 'gdpr' }
];
for (const lr of legalRoutes) {
  router.get(lr.path, (req, res) => {
    const categories = getCategories(getDb());
    const doc = getLegalPageContent(lr.key);
    const body = `
      <article class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <h1 class="font-display font-bold text-3xl sm:text-4xl mb-4">${escapeHtml(doc.heading)}</h1>
        <div class="space-y-4 text-gray-700 leading-relaxed [&_h2]:font-display [&_h2]:font-bold [&_h2]:text-xl [&_h2]:text-midnight [&_h2]:mt-8 [&_h2]:mb-2 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-1.5 [&_a]:text-electric-orange [&_a]:underline">
          ${doc.html}
        </div>
      </article>
    `;
    res.send(renderLayout({ title: doc.title, description: doc.description, canonicalPath: lr.path, csrfToken: res.locals.csrfToken, user: req.user, categories, body }));
  });
}

// ADMIN DASHBOARD PAGE
router.get('/admin', requireAdmin, (req, res) => {
  const categories = getCategories(getDb());
  const body = `
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div class="flex flex-col lg:flex-row gap-8">
        <aside class="lg:w-64 shrink-0 bg-midnight text-white rounded-2xl p-5 h-fit">
          <div class="mb-6">
            <div class="mb-3">${renderBrandLogo({ theme: 'dark', compact: true, href: '/' })}</div>
            <p class="text-[11px] uppercase tracking-widest text-electric-orange font-bold">AV Admin</p>
            <h1 class="font-display font-bold text-lg">Control Center</h1>
          </div>
          <nav class="space-y-1.5 text-sm" id="admin-nav">
            <button type="button" data-tab="overview" class="admin-tab w-full text-left px-3.5 py-2.5 rounded-xl bg-electric-orange text-white font-semibold">Dashboard Overview</button>
            <button type="button" data-tab="products" class="admin-tab w-full text-left px-3.5 py-2.5 rounded-xl hover:bg-white/10">Products &amp; Inventory</button>
            <button type="button" data-tab="categories" class="admin-tab w-full text-left px-3.5 py-2.5 rounded-xl hover:bg-white/10">Categories</button>
            <button type="button" data-tab="orders" class="admin-tab w-full text-left px-3.5 py-2.5 rounded-xl hover:bg-white/10">Orders</button>
            <button type="button" data-tab="customers" class="admin-tab w-full text-left px-3.5 py-2.5 rounded-xl hover:bg-white/10">Customers</button>
            <button type="button" data-tab="reviews" class="admin-tab w-full text-left px-3.5 py-2.5 rounded-xl hover:bg-white/10">Reviews</button>
            <button type="button" data-tab="coupons" class="admin-tab w-full text-left px-3.5 py-2.5 rounded-xl hover:bg-white/10">Coupons</button>
            <button type="button" data-tab="blogs" class="admin-tab w-full text-left px-3.5 py-2.5 rounded-xl hover:bg-white/10">Blog Management</button>
            <button type="button" data-tab="seo" class="admin-tab w-full text-left px-3.5 py-2.5 rounded-xl hover:bg-white/10">SEO Metadata</button>
            <button type="button" data-tab="privacy" class="admin-tab w-full text-left px-3.5 py-2.5 rounded-xl hover:bg-white/10">GDPR Requests</button>
          </nav>
        </aside>
        <div id="admin-content" class="flex-1 min-w-0 space-y-6">
          <div class="skeleton h-40 rounded-2xl"></div>
        </div>
      </div>
    </div>
    <script src="/assets/js/admin.js"></script>
  `;
  res.send(renderLayout({ title: 'Admin Dashboard | AV — Aesthetic Ventures', description: 'AV Store Administration', canonicalPath: '/admin', noindex: true, csrfToken: res.locals.csrfToken, user: req.user, categories, body }));
});

function render404(req, res, categories = []) {
  const body = `
    <section class="max-w-xl mx-auto px-4 py-24 text-center">
      <p class="text-6xl font-display font-bold text-electric-orange mb-4">404</p>
      <h1 class="font-display font-bold text-3xl mb-3">Page Not Found</h1>
      <p class="text-gray-600 mb-8">The page you are looking for might have been moved or does not exist.</p>
      <div class="flex justify-center gap-4">
        <a href="/" class="px-6 py-3 rounded-full bg-midnight text-white text-sm font-semibold hover:bg-electric-orange transition-colors">Back to Home</a>
        <a href="/shop" class="px-6 py-3 rounded-full border border-gray-300 text-sm font-semibold hover:border-midnight transition-colors">Browse Shop</a>
      </div>
    </section>
  `;
  return renderLayout({ title: '404 Page Not Found | AV — Aesthetic Ventures', description: 'Page not found.', canonicalPath: req.path, noindex: true, csrfToken: res.locals.csrfToken, user: req.user, categories, body });
}

router.use((req, res) => {
  const categories = getCategories(getDb());
  res.status(404).send(render404(req, res, categories));
});

module.exports = router;
