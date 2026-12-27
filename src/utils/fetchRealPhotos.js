const fs = require('fs');
const path = require('path');
const env = require('../config/env');
const { getDb } = require('../database/db');

// Distinct, curated Unsplash photo IDs for every product, category, blog, and hero
const PHOTO_MAP = {
  hero: '1593640408182-31c70c8268f5',

  // Categories
  'cat-audio-accessories': '1505740420928-5e560c06d30e',
  'cat-desk-essentials': '1518455027359-f3f8164ba6bd',
  'cat-computer-accessories': '1587829741301-dc798b83add3',
  'cat-mobile-accessories': '1511707171634-5f897ff02aa9',
  'cat-travel-essentials': '1553062407-98eeb64c6a62',
  'cat-smart-lifestyle': '1507473885765-e6ed057f782c',

  // Audio & Accessories (6)
  'av-studio-anc-wireless-headphones': '1505740420928-5e560c06d30e',
  'av-pulse-pro-tws-earbuds': '1590658268037-6bf12165a8df',
  'monolith-aluminum-headphone-stand': '1546435770-a3e426bf472b',
  'av-reference-usb-c-dac-amp': '1558089687-f282ffcbc126',
  'braided-ofc-studio-audio-cable': '1558403194-611308249627',
  'av-acoustic-desk-speaker-pair': '1545454675-3531b543be5d',

  // Desk Essentials (6)
  'merino-wool-felt-desk-mat': '1593062096033-9a26b09da705',
  'horizon-dual-tier-monitor-riser': '1527443224154-c4a3942d3acf',
  'lumina-asymmetric-monitor-light-bar': '1507473885765-e6ed057f782c',
  'modular-magnetic-cable-organizer-kit': '1591488320449-011701bb6704',
  'cnc-aluminum-catchall-valet-tray': '1586023492125-27b2c045efd7',
  'aero-ergonomic-under-desk-footrest': '1580480055273-228ff5388ef8',

  // Computer Accessories (6)
  'av-key75-low-profile-mechanical-keyboard': '1587829741301-dc798b83add3',
  'apex-pro-thunderbolt-4-dock': '1625842268584-8f3296236761',
  'apex-vertical-laptop-dock-stand': '1517336714731-489689fd1ca8',
  'av-glide-precision-wireless-mouse': '1527864550417-7fd91fc51a46',
  'airrise-portable-folding-laptop-stand': '1496181133206-80ce9b88a853',
  'nvme-enclosure-40gbps-usb4': '1597872200969-2b65d56bd16b',

  // Mobile Accessories (5)
  'av-magcharge-3-in-1-qi2-station': '1615526675159-e248c3021d3f',
  'aramid-carbon-magsafe-case': '1601784551446-20c9e07cdbdb',
  'av-100w-gan-prime-dual-charger': '1583863788434-e58a36330cf0',
  'magnetic-ring-grip-kickstand': '1512941937669-90a1b58e7e9c',
  'kevlar-240w-usb-c-cable': '1589492477829-5e65395b66cc',

  // Travel Essentials (5)
  'av-tech-dopp-kit-organizer': '1553062407-98eeb64c6a62',
  'volt-20000mah-100w-power-bank': '1609091839311-d5365f9ff1c5',
  'global-gan-65w-universal-adapter': '1544244015-0df4b3ffc6b0',
  'armor-magnetic-laptop-sleeve': '1548036328-c9fa89d128fa',
  'slim-rfid-aluminum-tracker-wallet': '1627123424574-724758594e93',

  // Smart Lifestyle (5)
  'av-focus-cube-pomodoro-timer': '1508962914676-134849a727f0',
  'halo-ambient-smart-desk-lamp': '1513506003901-1e6a229e2d15',
  'av-smart-insulated-mug': '1514228742587-6b1558fcca3d',
  'pureair-compact-desktop-purifier': '1585771724684-38269d6639fd',
  'e-ink-smart-desk-calendar-display': '1506784983877-45594efa4cbe',

  // Blogs (5)
  'blog-10-must-have-tech-accessories-for-students-2027': '1434030216411-0b793f4b4173',
  'blog-best-laptop-accessories-for-productivity': '1498050108023-c5249f4df085',
  'blog-how-to-build-a-minimalist-desk-setup': '1518455027359-f3f8164ba6bd',
  'blog-wireless-vs-wired-headphones-which-is-better': '1484704849700-f032a568e944',
  'blog-top-mobile-accessories-everyone-should-own': '1511707171634-5f897ff02aa9'
};

async function downloadWebp(photoId, outPath, width = 800) {
  if (fs.existsSync(outPath) && fs.statSync(outPath).size > 4000) return true;
  const url = `https://images.unsplash.com/photo-${photoId}?auto=format&fit=crop&w=${width}&fm=webp&q=80`;
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 3000) throw new Error(`Image too small (${buf.length} bytes) for ${url}`);
  fs.writeFileSync(outPath, buf);
  return true;
}

async function run() {
  const prodDir = path.join(env.ROOT_DIR, 'public', 'assets', 'images', 'products');
  const blogDir = path.join(env.ROOT_DIR, 'public', 'assets', 'images', 'blogs');
  const imgDir = path.join(env.ROOT_DIR, 'public', 'assets', 'images');
  fs.mkdirSync(prodDir, { recursive: true });
  fs.mkdirSync(blogDir, { recursive: true });

  // 1. Hero image
  await downloadWebp(PHOTO_MAP.hero, path.join(imgDir, 'hero-setup.webp'), 1200);
  console.log('Hero image ready');

  const db = getDb();

  // 2. Categories
  const categories = db.prepare('SELECT id, slug FROM categories').all();
  for (const cat of categories) {
    const pid = PHOTO_MAP[`cat-${cat.slug}`] || PHOTO_MAP.hero;
    const rel = `/assets/images/products/cat-${cat.slug}.webp`;
    await downloadWebp(pid, path.join(prodDir, `cat-${cat.slug}.webp`), 600);
    db.prepare('UPDATE categories SET image_url = ? WHERE id = ?').run(rel, cat.id);
  }
  console.log(`Updated ${categories.length} category images`);

  // 3. Products
  const products = db.prepare('SELECT id, slug, name FROM products').all();
  for (const p of products) {
    const pid = PHOTO_MAP[p.slug];
    if (!pid) {
      console.warn(`No photo mapping for product: ${p.slug}`);
      continue;
    }
    const rel = `/assets/images/products/${p.slug}.webp`;
    await downloadWebp(pid, path.join(prodDir, `${p.slug}.webp`), 800);
    db.prepare('UPDATE product_images SET image_url = ? WHERE product_id = ? AND is_primary = 1').run(rel, p.id);
    // Keep secondary image also pointing to a real photo or same crisp photo if SVG
    db.prepare('UPDATE product_images SET image_url = ? WHERE product_id = ? AND is_primary = 0').run(rel, p.id);
  }
  console.log(`Updated ${products.length} product images`);

  // 4. Blogs
  const blogs = db.prepare('SELECT id, slug FROM blogs').all();
  for (const b of blogs) {
    const pid = PHOTO_MAP[`blog-${b.slug}`] || PHOTO_MAP.hero;
    const rel = `/assets/images/blogs/${b.slug}.webp`;
    await downloadWebp(pid, path.join(blogDir, `${b.slug}.webp`), 1200);
    db.prepare('UPDATE blogs SET featured_image = ? WHERE id = ?').run(rel, b.id);
  }
  console.log(`Updated ${blogs.length} blog images`);
}

run().catch((err) => {
  console.error('Failed:', err);
  process.exit(1);
});
