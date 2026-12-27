const env = require('../config/env');
const { escapeHtml } = require('./validators');
const { renderBrandLogo } = require('./brandLogo');

function renderLayout({
  title,
  description,
  keywords = '',
  canonicalPath = '/',
  ogType = 'website',
  ogImage = '/assets/images/og-default.svg',
  jsonLd = [],
  noindex = false,
  csrfToken = '',
  user = null,
  categories = [],
  body = ''
}) {
  const canonicalUrl = `${env.SITE_URL}${canonicalPath}`;
  const fullOgImage = ogImage.startsWith('http') ? ogImage : `${env.SITE_URL}${ogImage}`;

  const orgSchema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'AV — Aesthetic Ventures',
    url: env.SITE_URL,
    logo: `${env.SITE_URL}/assets/images/av-logo.svg`,
    slogan: 'Upgrade Your Everyday.'
  };

  const allSchemas = [orgSchema, ...jsonLd];
  const schemaScripts = allSchemas
    .map((s) => `<script type="application/ld+json">${JSON.stringify(s)}</script>`)
    .join('\n  ');

  const gscMeta = env.GSC_VERIFICATION
    ? `<meta name="google-site-verification" content="${escapeHtml(env.GSC_VERIFICATION)}">` : '';
  const bingMeta = env.BING_VERIFICATION
    ? `<meta name="msvalidate.01" content="${escapeHtml(env.BING_VERIFICATION)}">` : '';

  const catDropdownLinks = categories.map((c) =>
    `<a href="/category/${escapeHtml(c.slug)}" class="block px-4 py-2 text-sm text-gray-700 hover:bg-soft-gray hover:text-electric-orange transition-colors">${escapeHtml(c.name)}</a>`
  ).join('');

  const mobileCatLinks = categories.map((c) =>
    `<a href="/category/${escapeHtml(c.slug)}" class="block py-2 text-sm text-gray-600 hover:text-midnight">${escapeHtml(c.name)}</a>`
  ).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  ${keywords ? `<meta name="keywords" content="${escapeHtml(keywords)}">` : ''}
  <meta name="robots" content="${noindex ? 'noindex, nofollow' : 'index, follow'}">
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}">
  ${gscMeta}
  ${bingMeta}
  <meta name="csrf-token" content="${escapeHtml(csrfToken)}">

  <!-- Open Graph -->
  <meta property="og:site_name" content="AV — Aesthetic Ventures">
  <meta property="og:type" content="${escapeHtml(ogType)}">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}">
  <meta property="og:image" content="${escapeHtml(fullOgImage)}">

  <!-- Twitter Card -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${escapeHtml(fullOgImage)}">

  <link rel="icon" type="image/svg+xml" href="/assets/images/av-logo.svg">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Poppins:wght@500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/assets/css/tailwind.css">
  <link rel="stylesheet" href="/assets/css/custom.css">
  ${schemaScripts}
  <script>
    window.__AV_CONFIG__ = {
      ga4Id: ${JSON.stringify(env.GA4_MEASUREMENT_ID)},
      user: ${JSON.stringify(user ? { id: user.id, full_name: user.full_name, email: user.email, role: user.role } : null)}
    };
  </script>
</head>
<body class="bg-white text-midnight antialiased min-h-screen flex flex-col">
  <!-- Announcement Bar -->
  <div class="bg-midnight text-white text-xs sm:text-sm py-2 px-4 text-center">
    <span class="font-medium">Free Express Shipping on orders over $100</span>
    <span class="mx-2 text-gray-500">|</span>
    <span>Use code <strong class="text-electric-orange">AV10</strong> for 10% off your first order</span>
  </div>

  <!-- Main Header -->
  <header class="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-gray-200 w-full">
    <div class="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
      <div class="flex items-center justify-between h-16 sm:h-[72px] gap-2 sm:gap-4 min-w-0">
        <div class="flex items-center gap-2 sm:gap-3 shrink-0">
          <button id="mobile-menu-btn" type="button" class="lg:hidden p-2 -ml-1 rounded-lg text-midnight hover:bg-gray-100 flex items-center justify-center shrink-0" aria-label="Open navigation menu">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"/></svg>
          </button>
          ${renderBrandLogo({ theme: 'light', compact: true, href: '/' })}
        </div>

        <nav class="hidden lg:flex items-center gap-5 xl:gap-7 shrink-0" aria-label="Primary navigation">
          <a href="/shop" class="text-sm font-semibold text-midnight hover:text-electric-orange transition-colors whitespace-nowrap">Shop All</a>
          <div class="relative group">
            <button type="button" class="inline-flex items-center gap-1 text-sm font-medium text-gray-700 hover:text-electric-orange transition-colors whitespace-nowrap py-2">
              <span>Categories</span>
              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg>
            </button>
            <div class="hidden group-hover:block absolute left-0 top-full w-56 bg-white border border-gray-200 rounded-2xl shadow-xl py-2 z-50">
              ${catDropdownLinks}
            </div>
          </div>
          <a href="/blog" class="text-sm font-medium text-gray-700 hover:text-electric-orange transition-colors whitespace-nowrap">Journal</a>
          <a href="/track-order" class="text-sm font-medium text-gray-700 hover:text-electric-orange transition-colors whitespace-nowrap">Track Order</a>
          <a href="/about" class="text-sm font-medium text-gray-700 hover:text-electric-orange transition-colors whitespace-nowrap">About</a>
        </nav>

        <div class="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <form action="/shop" method="GET" class="hidden xl:flex items-center relative w-48 2xl:w-56">
            <input type="search" name="q" placeholder="Search gear..." aria-label="Search products"
              class="w-full pl-9 pr-3 py-1.5 text-sm bg-soft-gray border border-gray-200 rounded-full focus:outline-none focus:border-midnight transition-colors">
            <svg class="w-4 h-4 text-gray-400 absolute left-3 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
          </form>

          <a href="/shop" class="hidden md:inline-flex xl:hidden p-2 rounded-full hover:bg-gray-100 transition-colors" aria-label="Search products" title="Search">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
          </a>

          <a href="/wishlist" class="p-2 rounded-full hover:bg-gray-100 transition-colors shrink-0" aria-label="Wishlist" title="Wishlist">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/></svg>
          </a>

          ${user ? `
            <a href="${user.role === 'admin' ? '/admin' : '/account'}" class="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full bg-soft-gray hover:bg-gray-200 transition-colors whitespace-nowrap shrink-0">
              <span>${escapeHtml(user.full_name.split(' ')[0])}</span>
              ${user.role === 'admin' ? '<span class="text-electric-orange">(Admin)</span>' : ''}
            </a>
          ` : `
            <a href="/login" class="hidden sm:inline-flex items-center px-3.5 py-1.5 text-xs font-semibold rounded-full border border-gray-300 hover:border-midnight transition-colors whitespace-nowrap shrink-0">Sign In</a>
          `}

          <button id="cart-drawer-btn" type="button" class="relative p-2 rounded-full hover:bg-gray-100 transition-colors shrink-0" aria-label="Open shopping cart">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"/></svg>
            <span id="header-cart-count" class="absolute -top-0.5 -right-0.5 bg-electric-orange text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">0</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Mobile Navigation Drawer -->
    <div id="mobile-menu" class="hidden lg:hidden border-t border-gray-200 bg-white px-4 py-4 space-y-2">
      <div class="flex items-center justify-between pb-3 mb-2 border-b border-gray-100">
        ${renderBrandLogo({ theme: 'light', compact: true, href: '/' })}
        <span class="text-[11px] font-semibold uppercase tracking-wider text-gray-400">Menu</span>
      </div>
      <form action="/shop" method="GET" class="mb-3">
        <input type="search" name="q" placeholder="Search products..." class="w-full px-4 py-2 text-sm bg-soft-gray border border-gray-200 rounded-lg">
      </form>
      <a href="/shop" class="block py-2 text-sm font-semibold text-midnight">Shop All</a>
      ${mobileCatLinks}
      <a href="/blog" class="block py-2 text-sm font-medium text-gray-700">Journal</a>
      <a href="/track-order" class="block py-2 text-sm font-medium text-gray-700">Track Order</a>
      <div class="pt-2 border-t border-gray-100 flex gap-3">
        ${user
          ? `<a href="${user.role === 'admin' ? '/admin' : '/account'}" class="text-sm font-semibold text-electric-orange">My Account</a>`
          : `<a href="/login" class="text-sm font-semibold text-midnight">Sign In</a><a href="/register" class="text-sm font-semibold text-electric-orange">Register</a>`
        }
      </div>
    </div>
  </header>

  <!-- Main Content -->
  <main class="flex-1 page-transition">
    ${body}
  </main>

  <!-- Premium Footer -->
  <footer class="bg-midnight text-white mt-20">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        <div>
          <div class="mb-4">${renderBrandLogo({ theme: 'dark', compact: false, href: '/' })}</div>
          <p class="text-sm text-gray-400 leading-relaxed mb-4">Upgrade Your Everyday. Minimalist technology accessories, desk essentials, and modern lifestyle objects engineered for calm focus.</p>
          <p class="text-xs text-gray-500">Privacy &amp; Support: privacy@aestheticventures.com</p>
        </div>

        <div>
          <h3 class="font-display font-semibold text-sm uppercase tracking-wider mb-4 text-gray-200">Shop</h3>
          <ul class="space-y-2.5 text-sm text-gray-400">
            <li><a href="/shop" class="hover:text-electric-orange transition-colors">All Products</a></li>
            ${categories.map((c) => `<li><a href="/category/${escapeHtml(c.slug)}" class="hover:text-electric-orange transition-colors">${escapeHtml(c.name)}</a></li>`).join('')}
          </ul>
        </div>

        <div>
          <h3 class="font-display font-semibold text-sm uppercase tracking-wider mb-4 text-gray-200">Company &amp; Support</h3>
          <ul class="space-y-2.5 text-sm text-gray-400">
            <li><a href="/about" class="hover:text-electric-orange transition-colors">About Us</a></li>
            <li><a href="/blog" class="hover:text-electric-orange transition-colors">AV Journal</a></li>
            <li><a href="/track-order" class="hover:text-electric-orange transition-colors">Order Tracking</a></li>
            <li><a href="/contact" class="hover:text-electric-orange transition-colors">Contact Us</a></li>
            <li><a href="/account" class="hover:text-electric-orange transition-colors">My Account</a></li>
          </ul>
        </div>

        <div>
          <h3 class="font-display font-semibold text-sm uppercase tracking-wider mb-4 text-gray-200">Legal &amp; Privacy</h3>
          <ul class="space-y-2.5 text-sm text-gray-400">
            <li><a href="/privacy-policy" class="hover:text-electric-orange transition-colors">Privacy Policy</a></li>
            <li><a href="/terms-and-conditions" class="hover:text-electric-orange transition-colors">Terms &amp; Conditions</a></li>
            <li><a href="/cookie-policy" class="hover:text-electric-orange transition-colors">Cookie Policy</a></li>
            <li><a href="/gdpr" class="hover:text-electric-orange transition-colors">GDPR / Data Privacy</a></li>
            <li><button type="button" onclick="window.AVCookie && window.AVCookie.openModal()" class="hover:text-electric-orange transition-colors text-left">Cookie Preferences</button></li>
          </ul>
        </div>
      </div>

      <div class="border-t border-gray-800 mt-12 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-500">
        <p>&copy; ${new Date().getFullYear()} AV — Aesthetic Ventures. All rights reserved.</p>
        <p>Demo E-Commerce Platform &bull; Checkout uses Demo Payment Mode (no real charges).</p>
      </div>
    </div>
  </footer>

  <!-- Slide-Over Cart Drawer -->
  <div id="cart-drawer-backdrop" class="hidden fixed inset-0 z-50 bg-black/50 backdrop-blur-xs">
    <div class="fixed right-0 top-0 h-full w-full max-w-md bg-white shadow-2xl flex flex-col">
      <div class="flex items-center justify-between px-6 py-4 border-b border-gray-200">
        <h2 class="font-display font-bold text-lg">Your Cart</h2>
        <button id="close-cart-drawer" type="button" class="p-2 rounded-full hover:bg-gray-100" aria-label="Close cart drawer">&times;</button>
      </div>
      <div id="cart-drawer-items" class="flex-1 overflow-y-auto p-6 space-y-4"></div>
      <div class="border-t border-gray-200 p-6 space-y-4 bg-soft-gray">
        <div class="flex items-center justify-between text-sm">
          <span class="text-gray-600">Subtotal</span>
          <span id="cart-drawer-subtotal" class="font-display font-bold text-lg">$0.00</span>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <a href="/cart" class="text-center py-2.5 px-4 rounded-lg border border-midnight text-sm font-semibold hover:bg-gray-100 transition-colors">View Cart</a>
          <a href="/checkout" class="text-center py-2.5 px-4 rounded-lg bg-electric-orange text-white text-sm font-semibold hover:bg-electric-orange-hover transition-colors">Checkout</a>
        </div>
      </div>
    </div>
  </div>

  <!-- Quick View Modal -->
  <div id="quick-view-modal" class="hidden fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
    <div class="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl relative">
      <button id="close-quick-view" type="button" class="absolute top-4 right-4 z-10 w-8 h-8 rounded-full bg-white/90 shadow flex items-center justify-center text-midnight hover:bg-gray-100" aria-label="Close quick view">&times;</button>
      <div id="quick-view-body" class="grid grid-cols-1 md:grid-cols-2"></div>
    </div>
  </div>

  <!-- Cookie Consent Banner -->
  <div id="cookie-banner" class="hidden fixed bottom-4 left-4 right-4 md:left-6 md:right-auto md:max-w-lg z-50 bg-midnight text-white p-5 rounded-2xl shadow-2xl border border-gray-800">
    <h3 class="font-display font-semibold text-sm mb-1.5">Your Privacy &amp; Cookie Preferences</h3>
    <p class="text-xs text-gray-300 leading-relaxed mb-4">
      We use essential cookies for cart &amp; session security. Analytics and marketing cookies remain disabled unless you consent.
      <a href="/cookie-policy" class="underline text-electric-orange">Cookie Policy</a>
    </p>
    <div class="flex flex-wrap gap-2">
      <button type="button" id="cookie-accept-all" class="px-4 py-2 rounded-lg bg-electric-orange hover:bg-electric-orange-hover text-white text-xs font-semibold transition-colors">Accept All</button>
      <button type="button" id="cookie-reject-nonessential" class="px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-white text-xs font-semibold transition-colors">Reject Non-Essential</button>
      <button type="button" id="cookie-customize-btn" class="px-4 py-2 rounded-lg border border-gray-600 hover:border-white text-xs font-semibold transition-colors">Customize</button>
    </div>
  </div>

  <!-- Cookie Preferences Modal -->
  <div id="cookie-modal" class="hidden fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
    <div class="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
      <div class="flex items-center justify-between mb-4">
        <h3 class="font-display font-bold text-lg">Customize Cookie Preferences</h3>
        <button type="button" id="cookie-modal-close" class="text-gray-500 hover:text-midnight text-xl">&times;</button>
      </div>
      <div class="space-y-4 text-sm">
        <div class="flex items-start justify-between gap-4 p-3 rounded-xl bg-soft-gray">
          <div>
            <p class="font-semibold">Essential Cookies</p>
            <p class="text-xs text-gray-600">Required for authentication, CSRF protection, and shopping cart.</p>
          </div>
          <input type="checkbox" checked disabled class="mt-1 accent-midnight">
        </div>
        <label class="flex items-start justify-between gap-4 p-3 rounded-xl border border-gray-200 cursor-pointer">
          <div>
            <p class="font-semibold">Analytics Cookies</p>
            <p class="text-xs text-gray-600">Helps us understand store traffic and improve navigation (GA4).</p>
          </div>
          <input type="checkbox" id="consent-analytics" class="mt-1 accent-electric-orange">
        </label>
        <label class="flex items-start justify-between gap-4 p-3 rounded-xl border border-gray-200 cursor-pointer">
          <div>
            <p class="font-semibold">Marketing Cookies</p>
            <p class="text-xs text-gray-600">Used for personalized product recommendations and promotions.</p>
          </div>
          <input type="checkbox" id="consent-marketing" class="mt-1 accent-electric-orange">
        </label>
      </div>
      <div class="mt-6 flex justify-end gap-3">
        <button type="button" id="cookie-save-prefs" class="px-5 py-2.5 rounded-lg bg-midnight text-white text-xs font-semibold hover:bg-gray-800">Save Preferences</button>
      </div>
    </div>
  </div>

  <!-- Toast Container -->
  <div id="av-toast-container" class="fixed bottom-5 right-5 z-50 space-y-2 pointer-events-none"></div>

  <script src="/assets/js/main.js"></script>
</body>
</html>`;
}

module.exports = { renderLayout };
