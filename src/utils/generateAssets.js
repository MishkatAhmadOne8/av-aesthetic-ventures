const fs = require('fs');
const path = require('path');
const env = require('../config/env');

function makeProductSvg(title, categoryName, accent = '#FF6B35', variant = 0) {
  const bg = variant === 1 ? '#111111' : '#F7F7F8';
  const fg = variant === 1 ? '#FFFFFF' : '#111111';
  const sub = variant === 1 ? '#9CA3AF' : '#6B7280';
  const card = variant === 1 ? '#1E1E1E' : '#FFFFFF';
  const safeTitle = String(title).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const safeCat = String(categoryName).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  // Simple geometric product silhouette based on category
  let icon = '';
  const catLower = categoryName.toLowerCase();
  if (catLower.includes('audio')) {
    icon = `<circle cx="300" cy="240" r="88" fill="none" stroke="${fg}" stroke-width="14"/>
            <rect x="194" y="220" width="32" height="72" rx="14" fill="${accent}"/>
            <rect x="374" y="220" width="32" height="72" rx="14" fill="${accent}"/>`;
  } else if (catLower.includes('desk')) {
    icon = `<rect x="170" y="180" width="260" height="140" rx="16" fill="${card}" stroke="${fg}" stroke-width="10"/>
            <rect x="255" y="320" width="90" height="24" rx="4" fill="${fg}"/>
            <rect x="220" y="344" width="160" height="12" rx="6" fill="${accent}"/>`;
  } else if (catLower.includes('computer')) {
    icon = `<rect x="180" y="170" width="240" height="150" rx="14" fill="${card}" stroke="${fg}" stroke-width="10"/>
            <rect x="150" y="325" width="300" height="18" rx="9" fill="${fg}"/>
            <circle cx="300" cy="245" r="24" fill="${accent}"/>`;
  } else if (catLower.includes('mobile')) {
    icon = `<rect x="235" y="145" width="130" height="220" rx="22" fill="${card}" stroke="${fg}" stroke-width="10"/>
            <circle cx="300" cy="255" r="34" fill="none" stroke="${accent}" stroke-width="8"/>
            <rect x="275" y="162" width="50" height="8" rx="4" fill="${fg}"/>`;
  } else if (catLower.includes('travel')) {
    icon = `<rect x="195" y="165" width="210" height="175" rx="24" fill="${card}" stroke="${fg}" stroke-width="10"/>
            <path d="M250 165 V138 A20 20 0 0 1 270 118 H330 A20 20 0 0 1 350 138 V165" fill="none" stroke="${accent}" stroke-width="10"/>
            <line x1="230" y1="245" x2="370" y2="245" stroke="${fg}" stroke-width="8" stroke-linecap="round"/>`;
  } else {
    icon = `<circle cx="300" cy="250" r="85" fill="${card}" stroke="${fg}" stroke-width="10"/>
            <circle cx="300" cy="250" r="42" fill="none" stroke="${accent}" stroke-width="8"/>
            <circle cx="300" cy="250" r="12" fill="${fg}"/>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">
  <rect width="600" height="600" fill="${bg}"/>
  <circle cx="480" cy="120" r="140" fill="${accent}" opacity="0.08"/>
  <circle cx="120" cy="480" r="120" fill="${fg}" opacity="0.04"/>
  ${icon}
  <text x="300" y="455" text-anchor="middle" font-family="Poppins, Inter, sans-serif" font-size="13" font-weight="600" letter-spacing="2" fill="${accent}">${safeCat.toUpperCase()}</text>
  <text x="300" y="485" text-anchor="middle" font-family="Poppins, Inter, sans-serif" font-size="20" font-weight="700" fill="${fg}">${safeTitle.slice(0, 32)}</text>
  <text x="300" y="520" text-anchor="middle" font-family="Inter, sans-serif" font-size="12" font-weight="500" letter-spacing="1.5" fill="${sub}">AV — AESTHETIC VENTURES</text>
</svg>`;
}

function makeBlogSvg(title, category) {
  const safeTitle = String(title).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const safeCat = String(category).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#111111"/>
      <stop offset="100%" stop-color="#1F2937"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#g)"/>
  <circle cx="1020" cy="140" r="220" fill="#FF6B35" opacity="0.16"/>
  <circle cx="180" cy="520" r="180" fill="#FFFFFF" opacity="0.05"/>
  <rect x="80" y="80" width="60" height="6" rx="3" fill="#FF6B35"/>
  <text x="80" y="130" font-family="Inter, sans-serif" font-size="20" font-weight="600" letter-spacing="3" fill="#FF6B35">${safeCat.toUpperCase()}</text>
  <text x="80" y="250" font-family="Poppins, Inter, sans-serif" font-size="44" font-weight="700" fill="#FFFFFF">${safeTitle.slice(0, 44)}</text>
  <text x="80" y="310" font-family="Poppins, Inter, sans-serif" font-size="44" font-weight="700" fill="#FFFFFF">${safeTitle.slice(44, 88)}</text>
  <text x="80" y="540" font-family="Inter, sans-serif" font-size="22" font-weight="500" fill="#9CA3AF">AV — AESTHETIC VENTURES JOURNAL</text>
</svg>`;
}

function makeHeroAndOgAssets() {
  const imgDir = path.join(env.ROOT_DIR, 'public', 'assets', 'images');
  const heroSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800" width="1200" height="800">
  <defs>
    <linearGradient id="hg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#111111"/>
      <stop offset="60%" stop-color="#1B1B1F"/>
      <stop offset="100%" stop-color="#27272A"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="800" fill="url(#hg)"/>
  <circle cx="900" cy="240" r="280" fill="#FF6B35" opacity="0.14"/>
  <circle cx="320" cy="640" r="220" fill="#FFFFFF" opacity="0.04"/>
  <rect x="260" y="180" width="680" height="400" rx="28" fill="#18181B" stroke="#2E2E35" stroke-width="4"/>
  <rect x="300" y="220" width="600" height="320" rx="14" fill="#111111"/>
  <circle cx="600" cy="380" r="95" fill="none" stroke="#FF6B35" stroke-width="10"/>
  <circle cx="600" cy="380" r="45" fill="#FF6B35" opacity="0.9"/>
  <rect x="520" y="580" width="160" height="36" rx="4" fill="#2E2E35"/>
  <rect x="460" y="616" width="280" height="14" rx="7" fill="#3F3F46"/>
  <rect x="780" y="450" width="240" height="160" rx="18" fill="#1F1F24" stroke="#FF6B35" stroke-width="3"/>
  <circle cx="900" cy="530" r="42" fill="none" stroke="#FFFFFF" stroke-width="6"/>
</svg>`;
  fs.writeFileSync(path.join(imgDir, 'hero-setup.svg'), heroSvg, 'utf8');

  const ogSvg = makeBlogSvg('AV — Aesthetic Ventures | Upgrade Your Everyday.', 'Premium Tech & Lifestyle');
  fs.writeFileSync(path.join(imgDir, 'og-default.svg'), ogSvg, 'utf8');
}

function ensureProductAsset(slug, name, categoryName) {
  const prodDir = path.join(env.ROOT_DIR, 'public', 'assets', 'images', 'products');
  if (!fs.existsSync(prodDir)) fs.mkdirSync(prodDir, { recursive: true });
  const webp = path.join(prodDir, `${slug}.webp`);
  if (fs.existsSync(webp) && fs.statSync(webp).size > 3000) {
    return [`/assets/images/products/${slug}.webp`, `/assets/images/products/${slug}.webp`];
  }
  const p1 = path.join(prodDir, `${slug}-1.svg`);
  const p2 = path.join(prodDir, `${slug}-2.svg`);
  if (!fs.existsSync(p1)) fs.writeFileSync(p1, makeProductSvg(name, categoryName, '#FF6B35', 0), 'utf8');
  if (!fs.existsSync(p2)) fs.writeFileSync(p2, makeProductSvg(name, categoryName, '#FF6B35', 1), 'utf8');
  return [`/assets/images/products/${slug}-1.svg`, `/assets/images/products/${slug}-2.svg`];
}

function ensureBlogAsset(slug, title, category) {
  const blogDir = path.join(env.ROOT_DIR, 'public', 'assets', 'images', 'blogs');
  if (!fs.existsSync(blogDir)) fs.mkdirSync(blogDir, { recursive: true });
  const webp = path.join(blogDir, `${slug}.webp`);
  if (fs.existsSync(webp) && fs.statSync(webp).size > 3000) {
    return `/assets/images/blogs/${slug}.webp`;
  }
  const p = path.join(blogDir, `${slug}.svg`);
  if (!fs.existsSync(p)) fs.writeFileSync(p, makeBlogSvg(title, category), 'utf8');
  return `/assets/images/blogs/${slug}.svg`;
}

module.exports = { makeHeroAndOgAssets, ensureProductAsset, ensureBlogAsset };
